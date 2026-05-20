

import { Protocol, ScanResult, ServerConfig, GeoLocation, ProxyConfig, Vulnerability, FtpFile } from "../types";

// Since browsers cannot make direct TCP/FTP connections, this service simulates
// the backend logic described in the Python script for demonstration purposes.

const SIMULATION_DELAY_MS = 600;

const MOCK_COUNTRIES: GeoLocation[] = [
  { country: 'United States', code: 'US', lat: 37.0902, lng: -95.7129 },
  { country: 'Germany', code: 'DE', lat: 51.1657, lng: 10.4515 },
  { country: 'Singapore', code: 'SG', lat: 1.3521, lng: 103.8198 },
  { country: 'Brazil', code: 'BR', lat: -14.2350, lng: -51.9253 },
  { country: 'Russia', code: 'RU', lat: 61.5240, lng: 105.3188 },
  { country: 'China', code: 'CN', lat: 35.8617, lng: 104.1954 },
  { country: 'Netherlands', code: 'NL', lat: 52.1326, lng: 5.2913 },
  { country: 'France', code: 'FR', lat: 46.2276, lng: 2.2137 },
];

const BANNERS = [
  "220 (vsFTPd 2.3.4)", // Vulnerable
  "220 ProFTPD 1.3.3c", // Vulnerable
  "220 ProFTPD 1.3.5", // Vulnerable
  "220 Microsoft FTP Service",
  "SSH-2.0-OpenSSH_8.2p1 Ubuntu-4ubuntu0.5",
  "SSH-2.0-Dropbear_2020.81",
  "220 FileZilla Server 1.4.1"
];

// Real-World Vulnerability Database
export const KNOWN_VULNERABILITIES: Vulnerability[] = [
    {
        id: 'cve-2011-2523',
        cve: 'CVE-2011-2523',
        name: 'vsFTPd 2.3.4 Backdoor',
        severity: 'Critical',
        description: 'vsFTPd 2.3.4 contains a backdoor command execution vulnerability. Sending a smiley face ":)" in the username on port 21 opens a shell on port 6200.',
        affectedVersions: ['vsFTPd 2.3.4'],
        exploitType: 'RCE',
        scriptId: 'exploit_vsftpd_backdoor.py'
    },
    {
        id: 'cve-2015-3306',
        cve: 'CVE-2015-3306',
        name: 'ProFTPD mod_copy RCE',
        severity: 'Critical',
        description: 'The mod_copy module in ProFTPD 1.3.5 allows remote attackers to read and write to arbitrary files via the SITE CPFR and SITE CPTO commands.',
        affectedVersions: ['ProFTPD 1.3.5'],
        exploitType: 'RCE',
        scriptId: 'exploit_proftpd_modcopy.py'
    },
    {
        id: 'cve-2010-4221',
        cve: 'CVE-2010-4221',
        name: 'ProFTPD IAC Buffer Overflow',
        severity: 'High',
        description: 'Stack-based buffer overflow in ProFTPD 1.3.2rc3 through 1.3.3b allows remote attackers to execute arbitrary code via a long telnet IAC command.',
        affectedVersions: ['ProFTPD 1.3.3', 'ProFTPD 1.3.2'],
        exploitType: 'RCE',
        scriptId: 'exploit_proftpd_iac.py'
    },
    {
        id: 'cve-2006-5815',
        cve: 'CVE-2006-5815',
        name: 'ProFTPD sreplace Buffer Overflow',
        severity: 'Critical',
        description: 'Buffer overflow in the sreplace function in ProFTPD 1.3.0 and earlier allows remote attackers to execute arbitrary code.',
        affectedVersions: ['ProFTPD 1.3.0'],
        exploitType: 'RCE',
        scriptId: 'exploit_proftpd_sreplace.py'
    },
    {
        id: 'cve-2018-15473',
        cve: 'CVE-2018-15473',
        name: 'OpenSSH User Enumeration',
        severity: 'Medium',
        description: 'OpenSSH through 7.7 is prone to a user enumeration vulnerability due to the discrepancy in timing when verifying valid vs invalid users.',
        affectedVersions: ['OpenSSH_2', 'OpenSSH_3', 'OpenSSH_4', 'OpenSSH_5', 'OpenSSH_6', 'OpenSSH_7.0', 'OpenSSH_7.1', 'OpenSSH_7.2', 'OpenSSH_7.3', 'OpenSSH_7.4', 'OpenSSH_7.5', 'OpenSSH_7.6', 'OpenSSH_7.7'],
        exploitType: 'InfoLeak',
        scriptId: 'exploit_openssh_enum.py'
    },
    {
        id: 'cve-2020-15778',
        cve: 'CVE-2020-15778',
        name: 'OpenSSH SCP Command Injection',
        severity: 'High',
        description: 'scp in OpenSSH through 8.3p1 allows command injection in the scp.c toremote function, as demonstrated by backtick characters in the destination argument.',
        affectedVersions: ['OpenSSH_8.0', 'OpenSSH_8.1', 'OpenSSH_8.2', 'OpenSSH_8.3'],
        exploitType: 'RCE',
        scriptId: 'exploit_openssh_scp.py'
    },
    {
        id: 'cve-2019-12815',
        cve: 'CVE-2019-12815',
        name: 'ProFTPD mod_copy Access Control Bypass',
        severity: 'High',
        description: 'Arbitrary file copy vulnerability in mod_copy in ProFTPD up to 1.3.5b allows remote attackers to execute arbitrary commands.',
        affectedVersions: ['ProFTPD 1.3.5b'],
        exploitType: 'RCE',
        scriptId: 'exploit_proftpd_135b.py'
    }
];

export const simulateCheck = async (config: ServerConfig, proxyDelay: number = 0): Promise<ScanResult> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate success logic
      const isSuccess = Math.random() > 0.3 || (config.password === 'password' || config.username === 'admin');
      
      // Simulate network conditions + Proxy Delay
      const baseLatency = Math.floor(Math.random() * 200) + 20;
      const connectionTime = baseLatency + proxyDelay;
      
      // Assign random location
      const randomGeo = MOCK_COUNTRIES[Math.floor(Math.random() * MOCK_COUNTRIES.length)];
      
      // Assign random banner or specific one if vulnerable testing
      const randomBanner = BANNERS[Math.floor(Math.random() * BANNERS.length)];

      let result: ScanResult = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        serverConfig: config,
        status: isSuccess ? 'success' : 'failed',
        connectionTimeMs: connectionTime,
        authTimeMs: isSuccess ? Math.floor(Math.random() * 100) + 10 : 0,
        message: '',
        errors: [],
        geo: randomGeo,
        banner: isSuccess ? randomBanner : undefined,
        usedProxy: proxyDelay > 0
      };

      if (isSuccess) {
        result.message = "Connected and Authenticated";
        result.pathExists = config.checkPath ? Math.random() > 0.5 : undefined;
        result.features = config.protocol === Protocol.FTP ? ['UTF8', 'SIZE', 'MDTM', 'REST STREAM'] : [];
      } else {
        const errors = [
          "Connection timed out",
          "Authentication failed: 530 Login incorrect",
          "Connection refused",
          "Host unreachable",
          "Error: 530 User cannot log in",
          "SSH: Handshake failed"
        ];
        const errorMsg = errors[Math.floor(Math.random() * errors.length)];
        result.message = errorMsg;
        result.errors = [errorMsg];
      }

      resolve(result);
    }, SIMULATION_DELAY_MS + proxyDelay);
  });
};

export const checkProxy = async (proxy: ProxyConfig): Promise<ProxyConfig> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const isAlive = Math.random() > 0.4;
            const lat = Math.floor(Math.random() * 800) + 50;
            
            const countries = ['US', 'DE', 'RU', 'CN', 'BR', 'FR', 'NL'];
            const types = ['elite', 'anonymous', 'transparent'] as const;

            resolve({
                ...proxy,
                status: isAlive ? 'active' : 'dead',
                latency: isAlive ? lat : undefined,
                country: isAlive ? countries[Math.floor(Math.random() * countries.length)] : undefined,
                anonymity: isAlive ? types[Math.floor(Math.random() * types.length)] : undefined,
                lastChecked: new Date().toISOString()
            });

        }, Math.random() * 1000 + 500);
    });
};

export const parseFileZillaXml = (xmlContent: string): ServerConfig[] => {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, "text/xml");
  const serverNodes = xmlDoc.getElementsByTagName("Server");
  const servers: ServerConfig[] = [];

  for (let i = 0; i < serverNodes.length; i++) {
    const node = serverNodes[i];
    const host = node.getElementsByTagName("Host")[0]?.textContent || "";
    const port = parseInt(node.getElementsByTagName("Port")[0]?.textContent || "21");
    const protocol = parseInt(node.getElementsByTagName("Protocol")[0]?.textContent || "0");
    const user = node.getElementsByTagName("User")[0]?.textContent || "";
    const pass = node.getElementsByTagName("Pass")[0]?.textContent || "";

    if (host && user) {
      servers.push({
        id: `fz-${i}-${Date.now()}`,
        host,
        port,
        protocol: protocol === 1 ? Protocol.SFTP : Protocol.FTP,
        username: user,
        password: pass
      });
    }
  }
  return servers;
};

// --- Vulnerability Simulation & Matching ---
export const scanForVulnerabilities = async (banner: string): Promise<Vulnerability[]> => {
    return new Promise(resolve => {
        // Use regex matching against the provided banner
        setTimeout(() => {
             const normalizedBanner = banner.toLowerCase();
             const found = KNOWN_VULNERABILITIES.filter(v => 
                v.affectedVersions.some(version => normalizedBanner.includes(version.toLowerCase()))
             );
             resolve(found);
        }, 500);
    });
};

// --- Mock File System ---
export const fetchMockFileList = async (path: string): Promise<FtpFile[]> => {
    return new Promise(resolve => {
        setTimeout(() => {
            if (path === '/' || path === '') {
                resolve([
                    { name: 'var', type: 'd', size: 0, date: '2023-10-01', permissions: 'drwxr-xr-x' },
                    { name: 'home', type: 'd', size: 0, date: '2023-11-15', permissions: 'drwxr-xr-x' },
                    { name: 'etc', type: 'd', size: 0, date: '2023-01-20', permissions: 'drwxr-xr-x' },
                    { name: 'readme.txt', type: '-', size: 1024, date: '2023-12-05', permissions: '-rw-r--r--' },
                    { name: 'backup.zip', type: '-', size: 45000000, date: '2023-12-01', permissions: '-rw-------' }
                ]);
            } else if (path.includes('var')) {
                 resolve([
                    { name: 'www', type: 'd', size: 0, date: '2023-10-01', permissions: 'drwxr-xr-x' },
                    { name: 'log', type: 'd', size: 0, date: '2023-11-15', permissions: 'drwxr-xr-x' },
                    { name: 'backups', type: 'd', size: 0, date: '2023-01-20', permissions: 'drwxr-xr-x' },
                 ]);
            } else if (path.includes('www')) {
                 resolve([
                    { name: 'html', type: 'd', size: 0, date: '2023-10-01', permissions: 'drwxr-xr-x' },
                    { name: 'index.php', type: '-', size: 5430, date: '2023-11-15', permissions: '-rw-r--r--' },
                    { name: 'config.php', type: '-', size: 120, date: '2023-01-20', permissions: '-rw-------' },
                 ]);
            } else {
                 resolve([]);
            }
        }, 500);
    });
};

// --- Nmap Simulation ---
export const simulateNmapScan = async (target: string, flags: any): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            let output = `Starting Nmap 7.94 at ${new Date().toISOString()}\n`;
            output += `Nmap scan report for ${target}\n`;
            output += `Host is up (0.0012s latency).\n`;
            
            if (flags.scanType === 'quick') {
                output += `Not shown: 997 closed ports\n`;
            } else if (flags.scanType === 'full') {
                 output += `Not shown: 65532 closed ports\n`;
            } else {
                 output += `Not shown: 995 closed ports\n`;
            }
            
            output += `PORT     STATE SERVICE`;
            if (flags.detectServiceVersion) output += ` VERSION`;
            output += `\n`;
            
            output += `21/tcp   open  ftp`;
            if (flags.detectServiceVersion) output += `     vsftpd 2.3.4`;
            output += `\n`;
            
            output += `22/tcp   open  ssh`;
            if (flags.detectServiceVersion) output += `     OpenSSH 8.2p1 Ubuntu`;
            output += `\n`;

            output += `80/tcp   open  http`;
            if (flags.detectServiceVersion) output += `    Apache httpd 2.4.41`;
            output += `\n`;

            if (flags.scanType !== 'quick') {
                output += `3306/tcp open  mysql`;
                if (flags.detectServiceVersion) output += `   MySQL 8.0`;
                output += `\n`;
            }

            if (flags.detectOS) {
                output += `\nDevice type: general purpose\n`;
                output += `Running: Linux 4.X|5.X\n`;
                output += `OS CPE: cpe:/o:linux:linux_kernel:4 cpe:/o:linux:linux_kernel:5\n`;
                output += `OS details: Linux 4.15 - 5.6\n`;
            }

            output += `\nNmap done: 1 IP address (1 host up) scanned in 4.52 seconds\n`;
            resolve(output);
        }, 2000);
    });
};