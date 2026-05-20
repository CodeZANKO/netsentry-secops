
const ftp = require('basic-ftp');
const { Client } = require('ssh2');
const net = require('net');

/**
 * Connects via raw TCP to grab the initial service banner/identification string.
 * This is more reliable for fingerprinting than authenticated clients.
 */
function getRawBanner(host, port, timeout = 2000) {
    return new Promise((resolve) => {
        let banner = '';
        const socket = new net.Socket();
        
        socket.setTimeout(timeout);
        
        socket.on('data', (data) => {
            const msg = data.toString();
            // SSH servers send identification string immediately: SSH-2.0-softwareversion
            // FTP servers send 220 greeting: 220 (vsFTPd 3.0.3)
            if (msg.startsWith('SSH-') || msg.startsWith('220')) {
                banner = msg.trim();
                socket.destroy();
            }
        });

        socket.on('timeout', () => {
            socket.destroy();
            resolve(null);
        });

        socket.on('error', (err) => {
            resolve(null);
        });

        socket.on('close', () => {
            resolve(banner || null);
        });

        socket.connect(port, host);
    });
}

/**
 * Core Logic for Scanning a Target
 * @param {string} host 
 * @param {number} port 
 * @param {number} protocol (0=FTP, 1=SFTP)
 * @param {string} username 
 * @param {string} password 
 * @param {string} checkPath 
 */
async function scanTarget(host, port, protocol, username, password, checkPath = null) {
    const start = Date.now();
    
    // 1. Attempt Raw Banner Grab first for accurate fingerprinting
    const rawBanner = await getRawBanner(host, port || (protocol === 0 ? 21 : 22));

    let result = {
        host,
        port,
        protocol: protocol === 0 ? 'FTP' : 'SFTP',
        status: 'failed',
        message: 'Unknown error',
        connectionTimeMs: 0,
        banner: rawBanner || null,
        pathExists: false,
        features: []
    };

    try {
        if (protocol === 0) { // FTP
            const client = new ftp.Client();
            client.ftp.verbose = false;
            
            try {
                await client.access({
                    host,
                    port: port || 21,
                    user: username,
                    password: password,
                    secure: false
                });

                result.status = 'success';
                result.message = 'Connected and Authenticated';
                result.features = client.ftp.features;
                
                // If raw grab failed, try command
                if (!result.banner) {
                    try {
                        result.banner = await client.send("SYST").then(r => r.message).catch(() => "Unknown");
                    } catch(e) {}
                }

                if (checkPath) {
                    try {
                        await client.cd(checkPath);
                        result.pathExists = true;
                    } catch(e) {
                        result.pathExists = false;
                    }
                }
            } catch (err) {
                result.status = 'failed';
                result.message = err.message || "FTP Connection Failed";
                if (err.code === 530) result.message = "Authentication Failed (530)";
                if (err.code === 'ECONNREFUSED') result.message = "Connection Refused";
            } finally {
                client.close();
            }

        } else { // SFTP
            await new Promise((resolve) => {
                const conn = new Client();
                conn.on('ready', () => {
                    result.status = 'success';
                    result.message = 'SSH Handshake & Auth Successful';
                    
                    conn.sftp((err, sftp) => {
                        if (err) {
                            result.message = "SSH OK, SFTP Failed";
                            conn.end();
                            return resolve();
                        }
                        if (checkPath) {
                            sftp.stat(checkPath, (err, stats) => {
                                if (!err && stats) result.pathExists = true;
                                conn.end();
                                resolve();
                            });
                        } else {
                            conn.end();
                            resolve();
                        }
                    });
                }).on('banner', (msg) => {
                    // Fallback banner if raw TCP didn't catch it
                    if (!result.banner) result.banner = msg.trim();
                }).on('error', (err) => {
                    result.status = 'failed';
                    result.message = err.message;
                    if (err.level === 'client-authentication') result.message = "Authentication Failed";
                    resolve();
                }).connect({
                    host,
                    port: port || 22,
                    username,
                    password,
                    readyTimeout: 5000
                });
            });
        }
    } catch (error) {
        result.message = error.message;
    }

    result.connectionTimeMs = Date.now() - start;
    return result;
}

/**
 * List files from an FTP or SFTP Server
 */
async function listFiles(host, port, protocol, user, password, path = '/') {
    const isSftp = protocol === 1 || protocol === 'SFTP' || port === 22;

    if (isSftp) {
        return new Promise((resolve, reject) => {
            const conn = new Client();
            conn.on('ready', () => {
                conn.sftp((err, sftp) => {
                    if (err) {
                        conn.end();
                        return reject(err);
                    }
                    sftp.readdir(path, (err, list) => {
                        conn.end();
                        if (err) return reject(err);
                        
                        // Map SSH2 stats to a common format
                        const files = list.map(item => ({
                            name: item.filename,
                            type: (item.attrs.isDirectory && item.attrs.isDirectory()) || (item.longname && item.longname.startsWith('d')) ? 'd' : '-',
                            size: item.attrs.size,
                            date: new Date(item.attrs.mtime * 1000).toISOString(),
                            permissions: item.longname ? item.longname.split(' ')[0] : 'N/A'
                        }));

                         // Sort: directories first
                         files.sort((a, b) => {
                            if (a.type === b.type) return a.name.localeCompare(b.name);
                            return a.type === 'd' ? -1 : 1;
                        });

                        resolve(files);
                    });
                });
            }).on('error', (err) => {
                reject(err);
            }).connect({
                host,
                port: port || 22,
                username: user,
                password: password,
                readyTimeout: 10000
            });
        });
    } else {
        const client = new ftp.Client();
        client.ftp.verbose = false;
        try {
            await client.access({
                host,
                port: port || 21,
                user,
                password,
                secure: false
            });
            const list = await client.list(path);
            return list.map(f => ({
                name: f.name,
                type: f.type === 2 ? 'd' : '-',
                size: f.size,
                date: f.rawModifiedAt ? f.rawModifiedAt.toISOString() : new Date().toISOString(),
                permissions: 'N/A'
            }));
        } catch(err) {
            throw err;
        } finally {
            client.close();
        }
    }
}

module.exports = { scanTarget, listFiles };
