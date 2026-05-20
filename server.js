

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const bcrypt = require('bcryptjs'); // Added bcrypt for security
const { scanTarget, listFiles } = require('./lib/core');
const fs = require('fs');
const https = require('https'); // Added for external API calls
const { exec } = require('child_process');
const nodemailer = require('nodemailer'); // Added for email support

const app = express();
const PORT = 3001;

// --- Middleware ---
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(bodyParser.json());
app.use(session({
    secret: 'netsentry_secops_secret_key_9921',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// --- SQLite Setup ---
const DB_FILE = './netsentry.db';
const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) console.error('Error opening database:', err.message);
    else {
        console.log('Connected to SQLite database.');
        initDB();
    }
});

function initDB() {
    db.serialize(() => {
        // Users Table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT,
            fullName TEXT,
            email TEXT,
            createdAt TEXT,
            lastLogin TEXT
        )`);

        // Scan Results Table
        db.run(`CREATE TABLE IF NOT EXISTS scan_results (
            id TEXT PRIMARY KEY,
            timestamp TEXT,
            host TEXT,
            port INTEGER,
            protocol TEXT,
            status TEXT,
            message TEXT
        )`);

        // SMTP Settings Table
        db.run(`CREATE TABLE IF NOT EXISTS smtp_settings (
            id INTEGER PRIMARY KEY,
            host TEXT,
            port INTEGER,
            secure INTEGER,
            user TEXT,
            pass TEXT,
            from_email TEXT,
            to_email TEXT,
            enabled INTEGER
        )`);

        // Check if admin exists, if not create default
        db.get("SELECT * FROM users WHERE username = ?", ['ftpzan'], (err, row) => {
            if (!row) {
                const salt = bcrypt.genSaltSync(10);
                const hash = bcrypt.hashSync('ftpzan', salt);
                
                const adminUser = {
                    id: 'root-001',
                    username: 'ftpzan',
                    password: hash,
                    role: 'admin',
                    fullName: 'System Administrator',
                    email: 'admin@netsentry.local',
                    createdAt: new Date().toISOString()
                };
                db.run(`INSERT INTO users (id, username, password, role, fullName, email, createdAt) 
                        VALUES (?, ?, ?, ?, ?, ?, ?)`, 
                        [adminUser.id, adminUser.username, adminUser.password, adminUser.role, adminUser.fullName, adminUser.email, adminUser.createdAt]);
                console.log('Default admin user created (password: ftpzan).');
            }
        });
        
        // Initialize SMTP default row
        db.get("SELECT * FROM smtp_settings WHERE id = 1", [], (err, row) => {
            if (!row) {
                db.run(`INSERT INTO smtp_settings (id, host, port, secure, user, pass, from_email, to_email, enabled)
                        VALUES (1, 'smtp.gmail.com', 587, 0, '', '', 'noreply@netsentry.local', 'admin@netsentry.local', 0)`);
            }
        });
    });
}

// --- Health Check ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'online', version: '1.0.0', db: 'sqlite3', timestamp: new Date().toISOString() });
});

// --- Auth Endpoints ---
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT * FROM users WHERE username = ?", [username], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        
        if (row) {
            // Check password with bcrypt
            const isValid = bcrypt.compareSync(password, row.password);
            if (isValid) {
                req.session.userId = row.id;
                req.session.role = row.role;
                
                // Update last login
                const now = new Date().toISOString();
                db.run("UPDATE users SET lastLogin = ? WHERE id = ?", [now, row.id]);
                
                // Remove password from response
                const { password, ...userWithoutPass } = row;
                res.json({ success: true, user: userWithoutPass });
            } else {
                res.status(401).json({ error: "Invalid credentials" });
            }
        } else {
            res.status(401).json({ error: "Invalid credentials" });
        }
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

app.get('/api/me', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Not authenticated" });
    db.get("SELECT id, username, role, fullName, email, createdAt, lastLogin FROM users WHERE id = ?", [req.session.userId], (err, row) => {
        if (row) res.json(row);
        else res.status(401).json({ error: "User not found" });
    });
});

// --- User Management Endpoints ---
app.get('/api/users', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
    
    db.all("SELECT id, username, role, fullName, email, createdAt, lastLogin FROM users", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/users', (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
    }

    const { id, username, password, role, fullName, email, createdAt } = req.body;
    
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);

    db.run(`INSERT INTO users (id, username, password, role, fullName, email, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, username, hash, role, fullName, email, createdAt],
        function(err) {
            if (err) return res.status(400).json({ error: err.message });
            res.json({ success: true, id: this.lastID });
        }
    );
});

// Update User Info
app.put('/api/users/:id', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
    
    // Only admin or the user themselves can update
    if (req.session.role !== 'admin' && req.session.userId !== req.params.id) {
        return res.status(403).json({ error: "Access denied" });
    }

    const { fullName, email, role, username } = req.body;

    // Retrieve the user from DB first to get their current role (in case non-admin is trying to modify role)
    db.get("SELECT role FROM users WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: "User not found" });

        // Non-admins cannot change roles
        const targetRole = req.session.role === 'admin' ? role : row.role;

        db.run(
            "UPDATE users SET fullName = ?, email = ?, role = ?, username = ? WHERE id = ?",
            [fullName, email, targetRole, username, req.params.id],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(400).json({ error: "Username is already taken." });
                    }
                    return res.status(500).json({ error: err.message });
                }
                res.json({ success: true });
            }
        );
    });
});

app.put('/api/users/:id/password', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
    
    // Only allow users to change their own password unless admin
    if (req.session.userId !== req.params.id && req.session.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
    }

    const { password } = req.body;
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);

    db.run("UPDATE users SET password = ? WHERE id = ?", [hash, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/users/:id', (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ error: "Access denied" });
    }
    
    db.run("DELETE FROM users WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// --- SMTP & Notification Endpoints ---

// Get SMTP Settings
app.get('/api/settings/smtp', (req, res) => {
    db.get("SELECT * FROM smtp_settings WHERE id = 1", [], (err, row) => res.json(row));
});

app.put('/api/settings/smtp', (req, res) => {
    const { host, port, secure, user, pass, toEmail, enabled } = req.body;
    db.run(`UPDATE smtp_settings SET host=?, port=?, secure=?, user=?, pass=?, to_email=?, enabled=? WHERE id=1`, 
           [host, port, secure ? 1 : 0, user, pass, toEmail, enabled ? 1 : 0], () => res.json({ success: true }));
});

// Test SMTP Connection
app.post('/api/settings/smtp/test', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
    
    const { host, port, secure, user, pass, fromEmail, toEmail } = req.body;
    
    const transporter = nodemailer.createTransport({
        host: host,
        port: port,
        secure: secure, // true for 465, false for other ports
        auth: {
            user: user,
            pass: pass,
        },
    });

    try {
        await transporter.verify();
        // Send a test email
        await transporter.sendMail({
            from: fromEmail,
            to: toEmail,
            subject: "NetSentry SecOps: Test Notification",
            text: "This is a test email from your NetSentry SecOps Security Dashboard. If you see this, SMTP is configured correctly.",
            html: "<b>NetSentry SecOps Notification System</b><br>This is a test email to verify your SMTP configuration."
        });
        
        res.json({ success: true, message: "Connection verified and test email sent." });
    } catch (error) {
        console.error("SMTP Test Error:", error);
        res.status(400).json({ success: false, error: error.message });
    }
});


// --- Nmap Endpoint ---
app.post('/api/nmap', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
    
    const { target, flags } = req.body;
    
    // Strict input sanitization for target to prevent command injection
    if (!/^[a-zA-Z0-9.-]+$/.test(target)) {
        return res.status(400).json({ success: false, error: "Invalid target format. Use hostname or IP only." });
    }

    // Map allowed flags to prevent arbitrary command execution
    const allowedFlags = [];
    if (flags.scanType === 'full') allowedFlags.push('-p-'); // All ports
    else if (flags.scanType === 'quick') allowedFlags.push('-F'); // Fast mode
    
    if (flags.detectServiceVersion) allowedFlags.push('-sV');
    if (flags.detectOS) allowedFlags.push('-O');
    if (flags.aggressive) allowedFlags.push('-A');
    if (flags.timing >= 0 && flags.timing <= 5) allowedFlags.push(`-T${flags.timing}`);

    const command = `nmap ${allowedFlags.join(' ')} ${target}`;
    console.log(`Executing: ${command}`);

    // Set a timeout to kill process if it takes too long (e.g., 60 seconds)
    exec(command, { timeout: 60000 }, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            // Check if nmap is missing
            if (error.code === 127 || error.message.includes('not found')) {
                 return res.json({ 
                    success: false, 
                    error: "Nmap binary not found on server. Please install nmap.",
                    stdout: stdout,
                    stderr: stderr
                });
            }
        }
        res.json({ success: true, stdout, stderr, error: error ? error.message : null });
    });
});

// --- Real Scan Logic ---
// app.post('/api/scan', async (req, res) => {
//     const { host, port, protocol, username, password, checkPath } = req.body;
    
//     // Use the shared core library
//     const result = await scanTarget(host, port, protocol, username, password, checkPath);
    
//     // Persist to SQLite
//     const id = Math.random().toString(36).substr(2, 9);
//     const ts = new Date().toISOString();
//     db.run(`INSERT INTO scan_results (id, timestamp, host, port, protocol, status, message) VALUES (?, ?, ?, ?, ?, ?, ?)`,
//         [id, ts, host, port, protocol === 0 ? 'FTP' : 'SFTP', result.status, result.message]);

//     // --- AUTOMATIC EMAIL NOTIFICATION ---
//     if (result.status === 'success') {
//         db.get("SELECT * FROM smtp_settings WHERE id = 1 AND enabled = 1", [], async (err, row) => {
//             if (!err && row) {
//                 try {
//                     const transporter = nodemailer.createTransport({
//                         host: row.host,
//                         port: row.port,
//                         secure: !!row.secure,
//                         auth: { user: row.user, pass: row.pass }
//                     });
                    
//                     const mailOptions = {
//                         from: row.from_email,
//                         to: row.to_email,
//                         subject: `[ALERT] Successful Access: ${host}`,
//                         html: `
//                             <div style="font-family: Arial, sans-serif; color: #333; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
//                                 <h2 style="color: #059669; margin-top: 0;">Target Breached / Access Confirmed</h2>
//                                 <p><strong>Target:</strong> ${host}:${port}</p>
//                                 <p><strong>Protocol:</strong> ${protocol === 0 ? 'FTP' : 'SFTP'}</p>
//                                 <p><strong>Credentials:</strong> ${username} / ${password}</p>
//                                 <p><strong>Timestamp:</strong> ${ts}</p>
//                                 <hr style="border: 0; border-top: 1px solid #eee;">
//                                 <p style="font-size: 12px; color: #666;">Sent by NetSentry SecOps Automation</p>
//                             </div>
//                         `
//                     };
                    
//                     transporter.sendMail(mailOptions, (error, info) => {
//                         if (error) console.error("Auto-email failed:", error);
//                         else console.log("Auto-email sent:", info.messageId);
//                     });
//                 } catch (e) {
//                     console.error("SMTP Error:", e);
//                 }
//             }
//         });
//     }

//     res.json(result);
// })
app.post('/api/scan', async (req, res) => {
    const { host, port, protocol, username, password, checkPath } = req.body;
    const result = await scanTarget(host, port, protocol, username, password, checkPath);
    
    const id = Math.random().toString(36).substr(2, 9);
    const ts = new Date().toISOString();
    db.run(`INSERT INTO scan_results (id, timestamp, host, port, protocol, status, message) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, ts, host, port, protocol === 0 ? 'FTP' : 'SFTP', result.status, result.message]);

    // AUTO-EMAIL ON SUCCESS
    if (result.status === 'success') {
        db.get("SELECT * FROM smtp_settings WHERE id = 1 AND enabled = 1", [], async (err, row) => {
            if (!err && row && row.to_email) {
                try {
                    const transporter = nodemailer.createTransport({
                        host: row.host, port: row.port, secure: !!row.secure,
                        auth: { user: row.user, pass: row.pass }
                    });
                    const mailOptions = {
                        from: row.from_email || 'noreply@netsentry.local',
                        to: row.to_email,
                        subject: `[NetSentry SecOps Alert] SUCCESSFUL ACCESS: ${host}`,
                        html: `
                            <div style="font-family: sans-serif; border: 1px solid #10b981; border-radius: 8px; padding: 20px; background-color: #f0fdf4;">
                                <h1 style="color: #047857; margin-top: 0;">Verified Credentials Found</h1>
                                <p>NetSentry SecOps has confirmed active access to the following target:</p>
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr><td style="padding: 8px; font-weight: bold; width: 120px;">Target IP:</td><td style="padding: 8px;">${host}</td></tr>
                                    <tr><td style="padding: 8px; font-weight: bold;">Port/Protocol:</td><td style="padding: 8px;">${port} / ${protocol === 0 ? 'FTP' : 'SFTP'}</td></tr>
                                    <tr><td style="padding: 8px; font-weight: bold;">Username:</td><td style="padding: 8px;"><code>${username}</code></td></tr>
                                    <tr><td style="padding: 8px; font-weight: bold;">Password:</td><td style="padding: 8px;"><code>${password}</code></td></tr>
                                    <tr><td style="padding: 8px; font-weight: bold;">Banner:</td><td style="padding: 8px;">${result.banner || 'Hidden'}</td></tr>
                                    <tr><td style="padding: 8px; font-weight: bold;">Time:</td><td style="padding: 8px;">${ts}</td></tr>
                                </table>
                                <div style="margin-top: 20px; font-size: 12px; color: #666; font-style: italic;">
                                    This report was automatically generated by the NetSentry SecOps Audit Engine.
                                </div>
                            </div>
                        `
                    };
                    transporter.sendMail(mailOptions);
                } catch (e) { console.error("SMTP Delivery Error:", e); }
            }
        });
    }
    res.json(result);
});

// --- Real File Listing Logic ---
app.post('/api/ftp/list', async (req, res) => {
  const ftp = require('basic-ftp');

async function listFiles(host, port, protocol, user, password, path) {
    const client = new ftp.Client(15000);
    client.ftp.verbose = false;

    try {
        await client.access({
            host,
            port,
            user,
            password,
            secure: protocol === 'ftps'
        });

        const list = await client.list(path);

        return list.map(f => {
            let modifiedAt = null;

            if (f.rawModifiedAt) {
                const d = new Date(f.rawModifiedAt);
                modifiedAt = isNaN(d.getTime()) ? null : d.toISOString();
            }

            return {
                name: f.name,
                type: f.type === 1 ? 'directory' : 'file',
                size: f.size || 0,
                modifiedAt,
                permissions: f.permissions || null
            };
        });

    } finally {
        client.close();
    }
}
    if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
});

// --- Exploit Search Endpoint (Real Data) ---
app.get('/api/exploit/search', (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: "Missing query" });

    // Using cve.circl.lu to fetch real CVEs matching the product/banner
    // This allows us to link to Exploit-DB via CVE ID
    const url = `https://cve.circl.lu/api/search/${encodeURIComponent(query)}`;
    
    const request = https.get(url, { headers: { 'User-Agent': 'NetSentry-SecOps/3.0' } }, (response) => {
        let data = '';
        response.on('data', (chunk) => data += chunk);
        response.on('end', () => {
            try {
                const json = JSON.parse(data);
                // Map to Vulnerability format, taking top results
                const results = json.data ? json.data.slice(0, 50).map(item => ({
                    id: item.id, // CVE-XXXX-XXXX
                    cve: item.id,
                    name: item.summary ? (item.summary.length > 120 ? item.summary.substring(0, 117) + '...' : item.summary) : 'No description',
                    severity: item.cvss ? (item.cvss > 7 ? 'Critical' : item.cvss > 4 ? 'Medium' : 'Low') : 'Unknown',
                    description: item.summary,
                    affectedVersions: [], 
                    exploitType: 'Unknown',
                    // Generate direct link to Exploit-DB search
                    link: `https://www.exploit-db.com/search?cve=${item.id}`
                })) : [];
                
                res.json({ success: true, count: results.length, data: results });
            } catch (e) {
                console.error("API Parse Error:", e);
                res.status(500).json({ error: "Failed to parse vulnerability database response" });
            }
        });
    });
    
    request.on('error', (e) => {
        console.error("API Request Error:", e);
        res.status(500).json({ error: "Failed to contact vulnerability database" });
    });
});

app.listen(PORT, () => {
    console.log(`\n NET_SENTRY LOCAL AGENT RUNNING ON PORT ${PORT}`);
    console.log(` ------------------------------------------------`);
    console.log(` ➜ API Status:  http://localhost:${PORT}/api/health`);
    console.log(` ➜ SQLite DB:   Initialized at ${DB_FILE}`);
});
