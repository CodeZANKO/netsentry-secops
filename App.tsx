import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Activity, ShieldAlert, Terminal, Play, 
  Upload, Search, Server, FileCheck, ShieldCheck,
  AlertTriangle, Download, RefreshCw, LayoutDashboard,
  Map, Globe, Wifi, Filter, X, Send, Lock, FileText, FolderOpen, Save,
  Database, Plus, Trash2, Tag, ChevronDown, Monitor, Clock, Zap, ShieldOff, Settings, Sliders,
  Network, CheckCircle, XCircle, Power, LogOut, User, Key, Shield, FileCode, Cloud, Folder,
  Users, UserPlus, BookOpen, HelpCircle, Info, GitBranch, CreditCard, Cpu, Edit, UserMinus, Cog,
  ArrowUpDown, ArrowUp, ArrowDown, Eye, Check, Bug, HardDrive, ExternalLink, List, Radar, Mail
} from 'lucide-react';
import { Protocol, ServerConfig, ScanResult, LogEntry, BruteForceConfig, Target, ProxyConfig, SystemUser, Vulnerability, FtpFile, NmapConfig, SmtpConfig } from './types';
import { simulateCheck, parseFileZillaXml, checkProxy, scanForVulnerabilities, fetchMockFileList, simulateNmapScan } from './services/mockFtpService';
import { saveTarget, getTargets, deleteTarget, saveResult, getResults, clearResults, saveProxy, getProxies, deleteProxy } from './services/dbService';
import { performRealScan, checkAgentHealth } from './services/agentService';
import StatsCard from './components/StatsCard';
import TerminalOutput from './components/TerminalOutput';
import NetworkVisualizer from './components/NetworkVisualizer';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';

const API_URL = 'http://localhost:3001/api';

// Pre-defined dictionary presets
const DICTIONARY_PRESETS = {
  default: {
    name: 'Default Credentials',
    users: ['root', 'admin', 'user', 'test', 'guest', 'info', 'oracle', 'postgres'],
    pass: ['123456', 'password', '12345678', '12345', 'admin', 'root', 'welcome', 'guest']
  },
  iot: {
    name: 'IoT / Embedded',
    users: ['admin', 'root', 'ubnt', 'support', 'user', 'service', 'pi', 'operator'],
    pass: ['admin', 'root', 'ubnt', 'password', '1234', '54321', '888888', '123456', 'realtek']
  },
  top100: {
    name: 'Top Common',
    users: ['root', 'admin', 'administrator', 'webadmin', 'sysadmin', 'netadmin', 'backup', 'operator'],
    pass: ['123456', 'password', '12345678', 'qwerty', '1234567890', '111111', '1234567', 'sunshine', 'princess', 'admin', 'welcome', '654321']
  }
};

interface NavButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}

const NavButton: React.FC<NavButtonProps> = ({ active, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group ${
      active 
        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
        : 'text-slate-400 hover:text-white hover:bg-slate-800'
    }`}
  >
    <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-slate-500 group-hover:text-white'}`} />
    {label}
  </button>
);

interface LoginProps {
    users: SystemUser[];
    onLogin: (user: SystemUser) => void;
}

const LoginScreen = ({ users, onLogin }: LoginProps) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
        // Attempt Real Backend Login (SQLite/Session)
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
            credentials: 'include'
        });

        if (res.ok) {
            const data = await res.json();
            onLogin(data.user);
            return;
        } else if (res.status === 401) {
            // Only show invalid credentials if we are sure the server is there
            setError('Access Denied: Invalid credentials (DB).');
            setIsLoading(false);
            return;
        }
    } catch (e) {
        // Fallback to Simulation Mode if Server is Offline
        console.warn("Backend unavailable, using local simulation auth");
    }

    // Simulate network authentication delay for offline/demo mode
    setTimeout(() => {
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        onLogin(user);
      } else {
        setError('Access Denied: Invalid credentials (Local).');
        setIsLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
       {/* Background Grid Animation */}
       <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>

       <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-8 relative z-10 backdrop-blur-xl">
          <div className="flex justify-center mb-8">
             <div className="bg-slate-800 p-4 rounded-full border border-slate-600 shadow-lg shadow-cyan-900/20">
                <ShieldCheck className="w-12 h-12 text-cyan-400" />
             </div>
          </div>
          
          <div className="text-center mb-8">
             <h1 className="text-2xl font-bold text-white tracking-tight">NetSentry SecOps Security Gateway</h1>
             <p className="text-slate-500 text-sm mt-2">Restricted Access. Authorized Personnel Only.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
             <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                   <User className="w-3 h-3" /> Identity
                </label>
                <input 
                   type="text" 
                   value={username}
                   onChange={(e) => setUsername(e.target.value)}
                   className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
                   placeholder="Enter username"
                />
             </div>
             
             <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                   <Key className="w-3 h-3" /> Credential
                </label>
                <input 
                   type="password" 
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                   className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
                   placeholder="Enter password"
                />
             </div>

             {error && (
                <div className="bg-red-900/20 border border-red-900/50 rounded-lg p-3 flex items-center gap-3 text-red-400 text-sm animate-in fade-in slide-in-from-top-2">
                   <AlertTriangle className="w-4 h-4" />
                   {error}
                </div>
             )}

             <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-3.5 rounded-lg shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed group"
             >
                {isLoading ? (
                   <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Authenticating...
                   </>
                ) : (
                   <>
                      <Shield className="w-4 h-4 group-hover:scale-110 transition-transform" />
                      Authenticate Session
                   </>
                )}
             </button>
          </form>
          
          <div className="mt-6 text-center">
             <p className="text-[10px] text-slate-600 font-mono">
                SECURE HANDSHAKE PROTOCOL v2.1<br/>
                ENCRYPTED CONNECTION ESTABLISHED
             </p>
          </div>
       </div>
    </div>
  );
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'targets' | 'proxy' | 'scan' | 'brute' | 'results' | 'settings' | 'about' | 'exploit' | 'files' | 'nmap'>('dashboard');
  
  // Real Agent State
  const [useRealAgent, setUseRealAgent] = useState(true);
  const [agentOnline, setAgentOnline] = useState(true);
  
  // System Users State
  const DEFAULT_USERS: SystemUser[] = [
      {
          id: 'root-001',
          username: 'ftpzan',
          password: 'ftpzan',
          role: 'admin',
          fullName: 'System Administrator',
          email: 'admin@netsentry.local',
          createdAt: new Date(Date.now() - 86400000 * 365).toISOString(),
          lastLogin: new Date().toISOString()
      }
  ];
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>(DEFAULT_USERS);
  const [newUser, setNewUser] = useState<Partial<SystemUser>>({ role: 'analyst' });
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  
  // Change Password State
  const [changePassForm, setChangePassForm] = useState({ current: '', new: '', confirm: '' });
  const [isChangePassOpen, setIsChangePassOpen] = useState(false);
  const [passMessage, setPassMessage] = useState({ type: '', text: '' });
// SMTP Config State
  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig>({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      user: '',
      pass: '',
      fromEmail: 'noreply@netsentry.local',
      toEmail: '',
      enabled: false
  });


  const [isSavingSmtp, setIsSavingSmtp] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [savedTargets, setSavedTargets] = useState<Target[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [showAdvancedBrute, setShowAdvancedBrute] = useState(true);
  
  // Exploit State
  const [exploitTarget, setExploitTarget] = useState({ host: '127.0.0.1', port: 21 });
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [detectedBanner, setDetectedBanner] = useState<string | null>(null);
  const [isSearchingVulns, setIsSearchingVulns] = useState(false);

  // File Manager State
  const [fileManagerConfig, setFileManagerConfig] = useState({ 
      host: '127.0.0.1', 
      port: 21, 
      user: 'anonymous', 
      pass: '',
      protocol: Protocol.FTP
  });
  const [currentPath, setCurrentPath] = useState('/');
  const [fileList, setFileList] = useState<FtpFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  // Nmap State
  const [nmapConfig, setNmapConfig] = useState<NmapConfig>({
      target: '127.0.0.1',
      scanType: 'regular',
      detectServiceVersion: true,
      detectOS: false,
      aggressive: false,
      timing: 3
  });
  const [nmapOutput, setNmapOutput] = useState("");
  const [isNmapRunning, setIsNmapRunning] = useState(false);

  // Proxy State
  const [proxies, setProxies] = useState<ProxyConfig[]>([]);
  const [proxyImportMode, setProxyImportMode] = useState<'paste' | 'file' | 'api'>('paste');
  const [proxyInputText, setProxyInputText] = useState("");
  const [isCheckingProxies, setIsCheckingProxies] = useState(false);
  const [useGlobalProxy, setUseGlobalProxy] = useState(false);

  // Filter & Sorting State
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'failed'>('all');
  const [filterProtocol, setFilterProtocol] = useState<'all' | 'ftp' | 'sftp'>('all');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({ key: 'timestamp', direction: 'desc' });
  const [selectedResult, setSelectedResult] = useState<ScanResult | null>(null);

  // Single Scan State
  const [singleHost, setSingleHost] = useState<ServerConfig>({
    id: 'manual',
    host: '127.0.0.1',
    port: 21,
    protocol: Protocol.FTP,
    username: 'admin',
    password: '',
    checkPath: '/'
  });

  // Target Management State
  const [isBulkTargetMode, setIsBulkTargetMode] = useState(false);
  const [bulkTargetText, setBulkTargetText] = useState("");
  const [newTarget, setNewTarget] = useState<Partial<Target>>({
    name: '',
    host: '',
    port: 21,
    protocol: Protocol.FTP,
    tags: [],
    username: 'admin',
    group: 'Default'
  });
  const [newTagInput, setNewTagInput] = useState("");

  // Brute Force State
  const [bruteConfig, setBruteConfig] = useState<BruteForceConfig>({
    targetHost: '192.168.1.15',
    targetPort: 22,
    protocol: Protocol.SFTP,
    usernames: DICTIONARY_PRESETS.default.users,
    passwords: DICTIONARY_PRESETS.default.pass,
    delayMs: 200,
    jitterMs: 100,
    stopOnBan: true
  });

  const shouldStopRef = useRef(false);

  // --- Session & Persistence Effects ---
  useEffect(() => {
      const initSession = async () => {
          try {
              const res = await fetch(`${API_URL}/me`, { credentials: 'include' });
              if (res.ok) {
                  const user = await res.json();
                  setCurrentUser(user);
                  setIsAuthenticated(true);
                  setUseRealAgent(true);
                  setAgentOnline(true);
                  addLog('info', `Backend session restored for ${user.username}`);
                  return;
              }
          } catch (e) {
              console.log("Backend offline, checking local storage...");
          }

          const sessionData = localStorage.getItem('netsentry_session');
          if (sessionData) {
              try {
                  const { userId, timestamp } = JSON.parse(sessionData);
                  const now = Date.now();
                  if (now - timestamp < 24 * 60 * 60 * 1000) {
                      const savedUsersStr = localStorage.getItem('netsentry_users');
                      const currentUsers = savedUsersStr ? JSON.parse(savedUsersStr) : DEFAULT_USERS;
                      const user = currentUsers.find((u: SystemUser) => u.id === userId);
                      if (user) {
                          setCurrentUser(user);
                          setIsAuthenticated(true);
                          setSystemUsers(currentUsers);
                          addLog('info', `Local session restored for ${user.username}`);
                      }
                  } else {
                      localStorage.removeItem('netsentry_session');
                  }
              } catch(e) {
                  localStorage.removeItem('netsentry_session');
              }
          }
      };
      
      initSession();
  }, []);

  useEffect(() => {
      if (activeTab === 'settings' && agentOnline) {
          // Fetch Users
          fetch(`${API_URL}/users`, { credentials: 'include' })
             .then(res => res.ok ? res.json() : [])
             .then(data => {
                 if (data.length > 0) setSystemUsers(data);
             })
             .catch(e => console.error("Failed to fetch users from backend", e));
             
          // Fetch SMTP Settings
          fetch(`${API_URL}/settings/smtp`, { credentials: 'include' })
              .then(res => res.ok ? res.json() : {})
              .then((data: any) => {
                  if (data.host) setSmtpConfig(data);
              })
              .catch(e => console.error("Failed to fetch SMTP settings", e));
      }
  }, [activeTab, agentOnline]);

  useEffect(() => {
    if (isAuthenticated) {
        const loadData = async () => {
            try {
                const dbTargets = await getTargets();
                setSavedTargets(dbTargets);
                
                const dbResults = await getResults();
                setResults(dbResults);
                
                const dbProxies = await getProxies();
                setProxies(dbProxies);

                addLog('info', `System initialized. Loaded ${dbTargets.length} targets.`);
            } catch (e) {
                console.error("Failed to load DB", e);
                addLog('error', 'Failed to load local database.');
            }
        };
        loadData();

        const interval = setInterval(async () => {
            const isOnline = await checkAgentHealth();
            setAgentOnline(isOnline);
        }, 5000);
        
        checkAgentHealth().then(setAgentOnline);

        return () => clearInterval(interval);
    }
  }, [isAuthenticated, useRealAgent]);

  const addLog = (type: LogEntry['type'], message: string) => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(36),
      timestamp: new Date().toISOString(),
      type,
      message
    }]);
  };

  const handleStopScan = () => {
    shouldStopRef.current = true;
    addLog('warning', '🛑 Operation aborted by user command.');
  };

  const handleLoginSuccess = (user: SystemUser) => {
      setCurrentUser(user);
      setIsAuthenticated(true);
      if (!agentOnline) {
          const updatedUsers = systemUsers.map(u => u.id === user.id ? {...u, lastLogin: new Date().toISOString()} : u);
          setSystemUsers(updatedUsers);
          localStorage.setItem('netsentry_session', JSON.stringify({ userId: user.id, timestamp: Date.now() }));
      }
  };

  const handleLogout = async () => {
      try {
          if (agentOnline) {
            await fetch(`${API_URL}/logout`, { method: 'POST', credentials: 'include' });
          }
      } catch (e) {}
      localStorage.removeItem('netsentry_session');
      setIsAuthenticated(false);
      setCurrentUser(null);
      setLogs([]);
      setActiveTab('dashboard');
  };


  // --- SMTP Handlers ---
  const handleSaveSmtp = async () => {
      if (!agentOnline) {
          addLog('error', 'Cannot save SMTP settings in offline/simulation mode.');
          return;
      }
      setIsSavingSmtp(true);
      try {
          const res = await fetch(`${API_URL}/settings/smtp`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(smtpConfig),
              credentials: 'include'
          });
          if (res.ok) {
              addLog('success', 'SMTP Configuration saved successfully.');
          } else {
              addLog('error', 'Failed to save SMTP settings.');
          }
      } catch (e) {
          addLog('error', 'Connection error while saving SMTP settings.');
      } finally {
          setIsSavingSmtp(false);
      }
  };

  const handleTestSmtp = async () => {
      if (!agentOnline) {
          addLog('error', 'Cannot test SMTP in offline/simulation mode.');
          return;
      }
      if (!smtpConfig.toEmail) {
           addLog('warning', 'Please specify a "To Email" address to test.');
           return;
      }
      setIsSavingSmtp(true);
      try {
          const res = await fetch(`${API_URL}/settings/smtp/test`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(smtpConfig),
              credentials: 'include'
          });
          const data = await res.json();
          if (data.success) {
              addLog('success', `Test email sent to ${smtpConfig.toEmail}`);
          } else {
              addLog('error', `SMTP Test Failed: ${data.error}`);
          }
      } catch (e) {
           addLog('error', 'Failed to connect to backend for SMTP test.');
      } finally {
          setIsSavingSmtp(false);
      }
  };

  // --- Nmap Handlers ---
  const handleNmapScan = async () => {
      setIsNmapRunning(true);
      setNmapOutput(`Starting Nmap scan on ${nmapConfig.target}...\nInitializing engine...\n`);
      
      if (useRealAgent && agentOnline) {
          try {
              const res = await fetch(`${API_URL}/nmap`, {
                  method: 'POST',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({
                      target: nmapConfig.target,
                      flags: nmapConfig
                  }),
                  credentials: 'include'
              });
              const data = await res.json();
              if (data.success) {
                  setNmapOutput(data.stdout || data.stderr);
                  addLog('success', 'Nmap scan completed successfully.');
              } else {
                  setNmapOutput(`Error: ${data.error}\n\n${data.stderr || ''}`);
                  addLog('error', `Nmap scan failed: ${data.error}`);
              }
          } catch (e: any) {
              setNmapOutput(`Connection Error: ${e.message}`);
              addLog('error', 'Failed to communicate with Nmap agent.');
          }
      } else {
          addLog('info', '[SIMULATION] Running mock Nmap scan...');
          const mockOutput = await simulateNmapScan(nmapConfig.target, nmapConfig);
          setNmapOutput(mockOutput);
          addLog('success', 'Nmap scan finished.');
      }
      setIsNmapRunning(false);
  };

  // --- Exploit Scanner Handlers ---
  const handleScanForExploits = async () => {
    setIsScanning(true);
    setIsSearchingVulns(false);
    setVulnerabilities([]);
    setDetectedBanner(null);
    addLog('info', `[EXPLOIT] Fingerprinting ${exploitTarget.host}:${exploitTarget.port}...`);

    let banner = '';

    if (useRealAgent && agentOnline) {
         try {
             const res = await performRealScan({
                 id: 'exploit-check',
                 host: exploitTarget.host,
                 port: exploitTarget.port,
                 protocol: Protocol.FTP,
                 username: 'anonymous',
                 password: 'anonymous'
             });
             banner = res.banner || '';
             if(!banner) addLog('warning', 'No banner retrieved from target. Authentication may be required.');
         } catch(e) {
             addLog('error', 'Exploit scan failed: Agent connection error');
         }
    } else {
        const res = await simulateCheck({
            id: 'exploit-check',
            host: exploitTarget.host,
            port: exploitTarget.port,
            protocol: Protocol.FTP,
            username: 'anonymous'
        });
        banner = res.banner || '';
    }

    if (banner) {
        setDetectedBanner(banner);
        addLog('success', `[FINGERPRINT] Banner Detected: ${banner}`);
        
        let cleanBanner = banner;
        if (cleanBanner.startsWith('220 ')) cleanBanner = cleanBanner.substring(4);
        if (cleanBanner.startsWith('SSH-2.0-')) cleanBanner = cleanBanner.substring(8);
        
        cleanBanner = cleanBanner.replace(/[()]/g, '');
        cleanBanner = cleanBanner.replace(/_/g, ' '); 
        if (cleanBanner.includes(' Ubuntu')) cleanBanner = cleanBanner.split(' Ubuntu')[0];
        if (cleanBanner.includes(' Debian')) cleanBanner = cleanBanner.split(' Debian')[0];
        
        const searchQuery = cleanBanner.trim();
        addLog('info', `[SEARCH] Querying Vulnerability Database for: "${searchQuery}"...`);

        setIsSearchingVulns(true);
        try {
            if (useRealAgent && agentOnline) {
                const res = await fetch(`${API_URL}/exploit/search?q=${encodeURIComponent(searchQuery)}`);
                const data = await res.json();
                
                if (data.success && data.data.length > 0) {
                    setVulnerabilities(data.data);
                    addLog('error', `[VULNERABILITY] Found ${data.count} confirmed exploits/CVEs!`);
                } else {
                    addLog('success', `[CLEAN] No known exploits found for "${searchQuery}" in public DB.`);
                }
            } else {
                const foundVulns = await scanForVulnerabilities(banner);
                setVulnerabilities(foundVulns);
                if (foundVulns.length > 0) {
                   addLog('error', `[VULNERABILITY] Found ${foundVulns.length} potential exploits!`);
                }
            }
        } catch (e) {
            addLog('error', 'Failed to query exploit database.');
        } finally {
            setIsSearchingVulns(false);
        }
    } else {
        addLog('error', 'Could not retrieve server banner.');
    }
    setIsScanning(false);
  };

  const handleLaunchExploit = (vuln: Vulnerability) => {
      if (vuln.link) {
          window.open(vuln.link, '_blank');
          addLog('info', `[BROWSER] Opening Exploit-DB for ${vuln.cve}...`);
          return;
      }
      addLog('warning', `[ATTACK] Launching exploit script: ${vuln.scriptId}...`);
  };

  // --- File Manager Handlers ---
  const handleListFiles = async (path: string = '/') => {
      setIsLoadingFiles(true);
      setCurrentPath(path);
      setFileList([]);

      if (useRealAgent && agentOnline) {
          try {
              const res = await fetch(`${API_URL}/ftp/list`, {
                  method: 'POST',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({
                      host: fileManagerConfig.host,
                      port: fileManagerConfig.port,
                      user: fileManagerConfig.user,
                      password: fileManagerConfig.pass,
                      path: path,
                      protocol: fileManagerConfig.protocol
                  })
              });
              const data = await res.json();
              if (data.success) {
                  setFileList(data.files);
                  addLog('success', `Listed ${data.files.length} items in ${path}`);
              } else {
                  addLog('error', `Failed to list files: ${data.error}`);
              }
          } catch (e) {
              addLog('error', 'Agent communication failed');
          }
      } else {
          const files = await fetchMockFileList(path);
          setFileList(files);
          addLog('info', `[MOCK] Retrieved file list for ${path}`);
      }
      setIsLoadingFiles(false);
  };

  // --- User Management Handlers ---
  const handleEditUser = (user: SystemUser) => {
      setNewUser({
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          password: '' 
      });
      setEditingUserId(user.id);
      setIsAddingUser(true);
  };

  const handleSaveUser = async () => {
      if (!newUser.username || !newUser.email) {
          alert("Please fill all required fields");
          return;
      }
      if (!editingUserId && !newUser.password) {
          alert("Password required for new users");
          return;
      }

      try {
          if (editingUserId) {
              if (agentOnline) {
                  const res = await fetch(`${API_URL}/users/${editingUserId}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ ...newUser }),
                      credentials: 'include'
                  });
                  if (!res.ok) throw new Error('Backend update failed');
                  
                  if (newUser.password) {
                       await fetch(`${API_URL}/users/${editingUserId}/password`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ password: newUser.password }),
                          credentials: 'include'
                      });
                  }
              } else {
                  setSystemUsers(prev => prev.map(u => 
                      u.id === editingUserId 
                      ? { ...u, ...newUser, password: newUser.password || u.password } as SystemUser
                      : u
                  ));
              }
              addLog('success', `User account updated: ${newUser.username}`);
          } else {
              const user: SystemUser = {
                  id: Math.random().toString(36).substr(2, 9),
                  username: newUser.username!,
                  password: newUser.password!,
                  role: newUser.role as any,
                  email: newUser.email!,
                  fullName: newUser.fullName || newUser.username!,
                  createdAt: new Date().toISOString()
              };

              if (agentOnline) {
                  const res = await fetch(`${API_URL}/users`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(user),
                      credentials: 'include'
                  });
                  if (!res.ok) throw new Error('Backend failed');
              } else {
                  setSystemUsers(prev => [...prev, user]);
                  localStorage.setItem('netsentry_users', JSON.stringify([...systemUsers, user]));
              }
              addLog('success', `New user account created: ${user.username}`);
          }

          if (agentOnline) {
              const list = await fetch(`${API_URL}/users`, { credentials: 'include' }).then(r => r.json());
              setSystemUsers(list);
          } else {
              if(!agentOnline) localStorage.setItem('netsentry_users', JSON.stringify(systemUsers));
          }

          setIsAddingUser(false);
          setEditingUserId(null);
          setNewUser({ role: 'analyst' });

      } catch (e) {
          addLog('error', 'Failed to save user data.');
          console.error(e);
      }
  };

  const handleDeleteUser = async (userId: string) => {
      if (userId === currentUser?.id) {
          alert("You cannot delete your own account.");
          return;
      }
      if (confirm("Are you sure you want to delete this user?")) {
          try {
              if (agentOnline) {
                  await fetch(`${API_URL}/users/${userId}`, { method: 'DELETE', credentials: 'include' });
                  setSystemUsers(prev => prev.filter(u => u.id !== userId));
              } else {
                  const updated = systemUsers.filter(u => u.id !== userId);
                  setSystemUsers(updated);
                  localStorage.setItem('netsentry_users', JSON.stringify(updated));
              }
              addLog('warning', `User account deleted: ${userId}`);
          } catch(e) {
              addLog('error', 'Failed to delete user.');
          }
      }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
      e.preventDefault();
      setPassMessage({ type: '', text: '' });

      if (!agentOnline && changePassForm.current !== currentUser?.password) {
          setPassMessage({ type: 'error', text: 'Current password incorrect.' });
          return;
      }
      
      if (changePassForm.new !== changePassForm.confirm) {
          setPassMessage({ type: 'error', text: 'New passwords do not match.' });
          return;
      }
      if (changePassForm.new.length < 6) {
          setPassMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
          return;
      }

      try {
          if (agentOnline && currentUser) {
              const res = await fetch(`${API_URL}/users/${currentUser.id}/password`, {
                  method: 'PUT',
                  headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({ password: changePassForm.new }),
                  credentials: 'include'
              });
              if(!res.ok) throw new Error('Update failed');
          } else {
              const updatedUsers = systemUsers.map(u => 
                  u.id === currentUser?.id ? { ...u, password: changePassForm.new } : u
              );
              setSystemUsers(updatedUsers);
              localStorage.setItem('netsentry_users', JSON.stringify(updatedUsers));
          }

          if(currentUser) setCurrentUser({ ...currentUser, password: changePassForm.new });

          setPassMessage({ type: 'success', text: 'Password updated successfully.' });
          setChangePassForm({ current: '', new: '', confirm: '' });
          setTimeout(() => setIsChangePassOpen(false), 2000);
          addLog('success', 'Security Credential Update: Password changed.');

      } catch (e) {
          setPassMessage({ type: 'error', text: 'Failed to update password on server.' });
      }
  };

  // --- Filter & Sorting Logic ---
  const processedResults = useMemo(() => {
    let data = results.filter(r => {
        const matchesText = r.serverConfig.host.toLowerCase().includes(filterText.toLowerCase()) || 
                           r.serverConfig.username.toLowerCase().includes(filterText.toLowerCase());
        const matchesStatus = filterStatus === 'all' ? true : r.status === filterStatus;
        const matchesProtocol = filterProtocol === 'all' ? true : 
            (filterProtocol === 'ftp' ? r.serverConfig.protocol === Protocol.FTP : r.serverConfig.protocol === Protocol.SFTP);
        return matchesText && matchesStatus && matchesProtocol;
    });

    return data.sort((a, b) => {
        let aVal: any = ''; 
        let bVal: any = '';

        if (sortConfig.key === 'host') {
            aVal = a.serverConfig.host;
            bVal = b.serverConfig.host;
        } else if (sortConfig.key === 'port') {
            aVal = a.serverConfig.port;
            bVal = b.serverConfig.port;
        } else if (sortConfig.key === 'protocol') {
            aVal = a.serverConfig.protocol;
            bVal = b.serverConfig.protocol;
        } else if (sortConfig.key === 'user') {
            aVal = a.serverConfig.username;
            bVal = b.serverConfig.username;
        } else {
            // @ts-ignore
            aVal = a[sortConfig.key];
            // @ts-ignore
            bVal = b[sortConfig.key];
        }

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });
  }, [results, filterText, filterStatus, filterProtocol, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleExport = (format: 'csv' | 'json' | 'xml') => {
      const data = processedResults;
      if (data.length === 0) {
          addLog('warning', 'No data to export.');
          return;
      }
      let content = '';
      let type = 'text/plain';
      let extension = '';

      if (format === 'json') {
          content = JSON.stringify(data, null, 2);
          type = 'application/json';
          extension = 'json';
      } else if (format === 'csv') {
          const headers = ['Timestamp', 'Host', 'Port', 'Protocol', 'User', 'Status', 'Time(ms)', 'Message'];
          const rows = data.map(r => [
              r.timestamp,
              r.serverConfig.host,
              r.serverConfig.port,
              r.serverConfig.protocol === Protocol.FTP ? 'FTP' : 'SFTP',
              r.serverConfig.username,
              r.status,
              r.connectionTimeMs,
              `"${r.message.replace(/"/g, '""')}"`
          ]);
          content = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
          type = 'text/csv';
          extension = 'csv';
      } else if (format === 'xml') {
          content = `<?xml version="1.0" encoding="UTF-8"?>
  <results>
    ${data.map(r => `
    <scan>
      <timestamp>${r.timestamp}</timestamp>
      <host>${r.serverConfig.host}</host>
      <port>${r.serverConfig.port}</port>
      <protocol>${r.serverConfig.protocol === Protocol.FTP ? 'FTP' : 'SFTP'}</protocol>
      <user>${r.serverConfig.username}</user>
      <status>${r.status}</status>
      <latency>${r.connectionTimeMs}</latency>
      <message>${r.message}</message>
    </scan>`).join('')}
  </results>`;
          type = 'application/xml';
          extension = 'xml';
      }

      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `scan_results_${new Date().toISOString().split('T')[0]}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      addLog('success', `Exported ${data.length} records to ${extension.toUpperCase()}.`);
  };

  // --- Tag Management ---
  const handleAddTag = () => {
    if (newTagInput.trim() && !newTarget.tags?.includes(newTagInput.trim())) {
      setNewTarget(prev => ({ ...prev, tags: [...(prev.tags || []), newTagInput.trim()] }));
      setNewTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setNewTarget(prev => ({ ...prev, tags: prev.tags?.filter(t => t !== tag) }));
  };

  const handleSaveTarget = async () => {
    if (!newTarget.name || !newTarget.host) {
      addLog('error', 'Target Name and Host are required.');
      return;
    }
    const targetToSave: Target = {
      id: Math.random().toString(36).substr(2, 9),
      name: newTarget.name,
      host: newTarget.host,
      port: newTarget.port || 21,
      protocol: newTarget.protocol || Protocol.FTP,
      tags: newTarget.tags || [],
      username: newTarget.username,
      group: newTarget.group || 'Default',
      notes: newTarget.notes,
      createdAt: new Date().toISOString()
    };
    await saveTarget(targetToSave);
    setSavedTargets(prev => [...prev, targetToSave]);
    addLog('success', `Target "${targetToSave.name}" saved to library.`);
    setNewTarget({
        name: '',
        host: '',
        port: 21,
        protocol: Protocol.FTP,
        tags: [],
        username: 'admin',
        group: 'Default',
        notes: ''
    });
  };

  const handleBulkSaveTargets = async () => {
    if (!bulkTargetText.trim()) return;
    const lines = bulkTargetText.split('\n');
    let count = 0;
    const newTargets: Target[] = [];
    
    for (const line of lines) {
        const clean = line.trim();
        if(!clean) continue;
        
        let host = clean;
        let port = 21;
        let protocol = Protocol.FTP;
        
        if (clean.includes('sftp://')) {
            protocol = Protocol.SFTP;
            host = clean.replace('sftp://', '');
            port = 22;
        } else if (clean.includes('ftp://')) {
             host = clean.replace('ftp://', '');
        }
        
        if (host.includes(':')) {
            const parts = host.split(':');
            host = parts[0];
            port = parseInt(parts[1]) || port;
        }
        
        const t: Target = {
            id: Math.random().toString(36).substr(2, 9),
            name: host,
            host: host,
            port: port,
            protocol: protocol,
            tags: ['bulk-import'],
            username: 'anonymous',
            group: 'Imported',
            createdAt: new Date().toISOString()
        };
        newTargets.push(t);
        await saveTarget(t);
        count++;
    }
    
    setSavedTargets(prev => [...prev, ...newTargets]);
    setBulkTargetText("");
    setIsBulkTargetMode(false);
    addLog('success', `Imported ${count} targets to library.`);
  };

  const handleDeleteTarget = async (id: string) => {
    await deleteTarget(id);
    setSavedTargets(prev => prev.filter(t => t.id !== id));
    addLog('info', 'Target removed from library.');
  };

  const loadTargetToScan = (target: Target) => {
    setSingleHost({
        id: target.id,
        host: target.host,
        port: target.port,
        protocol: target.protocol,
        username: target.username || 'admin',
        password: '',
        checkPath: '/'
    });
    setActiveTab('scan');
    addLog('info', `Loaded target "${target.name}" into scanner.`);
  };

  const loadTargetToBrute = (target: Target) => {
    setBruteConfig(prev => ({
        ...prev,
        targetHost: target.host,
        targetPort: target.port,
        protocol: target.protocol
    }));
    setActiveTab('brute');
    addLog('warning', `Target "${target.name}" loaded into Brute Force module.`);
  };

  const parseAndAddProxies = async (text: string) => {
    const lines = text.split(/[\n\s,]+/);
    let addedCount = 0;
    const newProxies: ProxyConfig[] = [];
    const proxyRegex = /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}):(\d{1,5})$/;
    for (const line of lines) {
        const cleanLine = line.trim();
        const match = cleanLine.match(proxyRegex);
        if (match) {
            newProxies.push({
                 id: Math.random().toString(36).substr(2, 9),
                 ip: match[1],
                 port: parseInt(match[2]),
                 protocol: 'HTTP',
                 status: 'untested'
            });
            addedCount++;
        }
    }
    if (addedCount > 0) {
        for(const p of newProxies) {
            await saveProxy(p);
        }
        setProxies(prev => [...prev, ...newProxies]);
        return addedCount;
    }
    return 0;
  };

  const handleImportProxies = async () => {
      if (!proxyInputText.trim()) return;
      addLog('info', 'Parsing proxy list...');
      const count = await parseAndAddProxies(proxyInputText);
      if(count > 0) {
          addLog('success', `Imported ${count} unique proxies to manager.`);
          setProxyInputText("");
      } else {
          addLog('error', 'No valid IP:Port patterns found in input.');
      }
  };

  const handleProxyFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (event) => {
          const text = event.target?.result as string;
          addLog('info', `Processing proxy file: ${file.name}`);
          const count = await parseAndAddProxies(text);
          if (count > 0) {
              addLog('success', `File Import: Added ${count} proxies.`);
          } else {
              addLog('warning', 'File contained no valid proxy formats.');
          }
      };
      reader.readAsText(file);
  };

  const handleFetchPublicProxies = () => {
      addLog('info', 'Connecting to Public Proxy Directory API (Simulated)...');
      setTimeout(async () => {
          const mockList = `
            104.16.20.15:80
            45.79.12.118:8080
            203.0.113.45:3128
            185.199.111.153:80
            51.15.22.10:8080
            172.67.198.12:443
          `;
          setProxyInputText(mockList.trim());
          addLog('success', 'API Response: Received 6 proxy candidates. Review and click Import.');
      }, 1000);
  };

  const handleDeleteProxy = async (id: string) => {
      await deleteProxy(id);
      setProxies(prev => prev.filter(p => p.id !== id));
  };

  const handleCheckProxies = async () => {
      setIsCheckingProxies(true);
      addLog('info', `Testing ${proxies.length} proxies...`);
      const checkedProxies: ProxyConfig[] = [];
      for(const proxy of proxies) {
          const updated = await checkProxy(proxy);
          await saveProxy(updated);
          checkedProxies.push(updated);
      }
      setProxies(checkedProxies);
      setIsCheckingProxies(false);
      addLog('info', 'Proxy check completed.');
  };
  
  const getActiveProxyDelay = () => {
      return useGlobalProxy ? Math.floor(Math.random() * 500) + 200 : 0;
  };

  const handleSingleScan = async () => {
    if (useRealAgent && !agentOnline) {
        addLog('error', 'Local Agent is OFFLINE. Please run "node server.js" or switch to Simulation mode.');
        return;
    }

    setIsScanning(true);
    const proxyDelay = getActiveProxyDelay();
    if(useGlobalProxy) addLog('info', `Routing scan through proxy chain (+${proxyDelay}ms latency)...`);

    addLog('info', `Initiating Handshake [${useRealAgent ? 'REAL' : 'SIM'}] with ${singleHost.host}:${singleHost.port}...`);
    try {
      let result;
      if (useRealAgent) {
          result = await performRealScan(singleHost);
      } else {
          result = await simulateCheck(singleHost, proxyDelay);
      }
      
      setResults(prev => [result, ...prev]);
      await saveResult(result);

      addLog(result.status === 'success' ? 'success' : 'error', `${result.status.toUpperCase()}: ${result.message} (${result.connectionTimeMs}ms)`);
    } catch (e) {
      addLog('error', 'Critical error during socket operation');
    }
    setIsScanning(false);
  };
  
  const handleBruteForce = async () => {
      if (useRealAgent && !agentOnline) {
          addLog('error', 'Local Agent is OFFLINE. Cannot perform real attacks without backend.');
          return;
      }

      shouldStopRef.current = false;
      setIsScanning(true);
      
      const userList = bruteConfig.usernames.filter(u => u.trim());
      const passList = bruteConfig.passwords.filter(p => p.trim());
      const totalCombos = userList.length * passList.length;

      const proxyDelay = getActiveProxyDelay();
      if(useGlobalProxy) addLog('warning', `[PROXY] Attack traffic routed via proxy (+${proxyDelay}ms avg latency).`);

      addLog('warning', `[BRUTE_FORCE] Target: ${bruteConfig.targetHost}:${bruteConfig.targetPort} [MODE: ${useRealAgent ? 'REAL' : 'SIMULATION'}]`);
      addLog('info', `[CONFIG] Delay: ${bruteConfig.delayMs}ms | Jitter: ${bruteConfig.jitterMs}ms | BanDetect: ${bruteConfig.stopOnBan ? 'ON' : 'OFF'}`);
      addLog('info', `[BRUTE_FORCE] Loaded Dictionary: ${userList.length} users, ${passList.length} passwords (${totalCombos} combinations)`);

      let attempts = 0;
      let found = false;
      let consecutiveConnectionErrors = 0;

      for (const user of userList) {
        if (shouldStopRef.current) break;
        
        for (const pass of passList) {
          if (shouldStopRef.current) break;
          
          const jitter = Math.floor(Math.random() * bruteConfig.jitterMs);
          const waitTime = bruteConfig.delayMs + jitter;
          
          if (waitTime > 0) {
              await new Promise(r => setTimeout(r, waitTime));
          }

          const config: ServerConfig = {
            id: `bf-${Date.now()}-${attempts}`,
            host: bruteConfig.targetHost,
            port: bruteConfig.targetPort,
            protocol: bruteConfig.protocol,
            username: user,
            password: pass
          };

          try {
              let result;
              if (useRealAgent) {
                  result = await performRealScan(config);
              } else {
                  result = await simulateCheck(config, proxyDelay);
              }

              setResults(prev => [result, ...prev]);
              await saveResult(result);
              
              if (result.status === 'failed' && (
                  result.message.toLowerCase().includes("refused") || 
                  result.message.toLowerCase().includes("unreachable") || 
                  result.message.toLowerCase().includes("timed out")
              )) {
                  consecutiveConnectionErrors++;
              } else {
                  consecutiveConnectionErrors = 0;
              }

              if (bruteConfig.stopOnBan && consecutiveConnectionErrors >= 3) {
                  addLog('error', '🛑 IDS/IPS Ban detected! Multiple connection failures. Aborting sequence to prevent lockout.');
                  shouldStopRef.current = true;
                  break;
              }

              if (result.status === 'success') {
                addLog('success', `[PWNED] 🔓 CRITICAL: Valid credentials found! ${user}:${pass} @ ${config.host}`);
                found = true;
                if (useRealAgent) shouldStopRef.current = true;
              } else {
                 if (attempts % 3 === 0) {
                   addLog('info', `[ATTEMPT] ${user}:****** failed (${result.message})`);
                 }
              }
          } catch (e) {
              addLog('error', `Simulation error: ${e}`);
          }
          attempts++;
        }
      }
      
      if (shouldStopRef.current) {
          addLog('warning', `Brute force sequence stopped. ${attempts} vectors tested.`);
      } else {
          addLog('info', `Brute force sequence concluded. ${attempts} vectors tested.`);
          if (!found) addLog('info', 'No valid credentials discovered in current dictionary.');
      }
      
      setIsScanning(false);
  };
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;
        addLog('info', `Importing configuration: ${file.name}...`);
        try {
          const configs = parseFileZillaXml(text);
          addLog('success', `Parsed ${configs.length} endpoints from XML.`);
          
          setIsScanning(true);
          shouldStopRef.current = false;
          const proxyDelay = getActiveProxyDelay();

          for (const config of configs) {
              if (shouldStopRef.current) break;
              
              let result;
              if (useRealAgent) {
                  result = await performRealScan(config);
              } else {
                  result = await simulateCheck(config, proxyDelay);
              }
              setResults(prev => [result, ...prev]);
              await saveResult(result);
          }
          setIsScanning(false);
          addLog('success', 'Batch scan completed.');
        } catch (err) {
          addLog('error', 'Malformed XML structure detected.');
        }
      };
      reader.readAsText(file);
  };
  
  const handlePresetLoad = (type: keyof typeof DICTIONARY_PRESETS) => {
      const preset = DICTIONARY_PRESETS[type];
      setBruteConfig(prev => ({
          ...prev,
          usernames: preset.users,
          passwords: preset.pass
      }));
      addLog('info', `Loaded dictionary preset: ${preset.name}`);
  };

  const handleListUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'usernames' | 'passwords') => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          const text = event.target?.result as string;
          const items = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
          setBruteConfig(prev => ({
              ...prev,
              [target]: items
          }));
          addLog('success', `Loaded ${items.length} unique entries into ${target} list.`);
      };
      reader.readAsText(file);
  };

  const handleComboUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (event) => {
          const text = event.target?.result as string;
          const lines = text.split(/\r?\n/);
          const newUsers = new Set<string>();
          const newPass = new Set<string>();
          
          let count = 0;
          lines.forEach(line => {
              if (line.includes(':')) {
                  const parts = line.split(':');
                  if (parts.length >= 2) {
                     const u = parts[0].trim();
                     const p = parts.slice(1).join(':').trim();
                     if (u) newUsers.add(u);
                     if (p) newPass.add(p);
                     count++;
                  }
              }
          });
          
          setBruteConfig(prev => ({
              ...prev,
              usernames: Array.from(newUsers),
              passwords: Array.from(newPass)
          }));
          addLog('success', `Parsed Combo List: ${count} pairs processed. Extracted ${newUsers.size} unique users and ${newPass.size} unique passwords.`);
      };
      reader.readAsText(file);
  };

  const downloadList = (content: string[], filename: string) => {
      const element = document.createElement("a");
      const file = new Blob([content.join('\n')], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = filename;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
  };

  const handleClearHistory = async () => {
      await clearResults();
      setResults([]);
      addLog('info', 'Database cleared.');
  };

  // Stats for charts
  const stats = {
    total: results.length,
    success: results.filter(r => r.status === 'success').length,
    failed: results.filter(r => r.status === 'failed').length,
    avgLatency: results.length > 0 
      ? Math.round(results.reduce((acc, curr) => acc + curr.connectionTimeMs, 0) / results.length) 
      : 0
  };
  
  const protocolData = [
    { name: 'FTP', value: results.filter(r => r.serverConfig.protocol === Protocol.FTP).length, color: '#0ea5e9' },
    { name: 'SFTP', value: results.filter(r => r.serverConfig.protocol === Protocol.SFTP).length, color: '#8b5cf6' }
  ];

  // --- Auth Check ---
  if (!isAuthenticated) {
      return <LoginScreen users={systemUsers} onLogin={handleLoginSuccess} />;
  }

  return (
    <div className="h-screen bg-slate-900 text-slate-200 flex overflow-hidden font-sans selection:bg-cyan-500/30">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900/50 border-r border-slate-800 flex flex-col backdrop-blur-sm z-20">
        <div className="p-6 border-b border-slate-800 bg-slate-900">
          <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-tighter flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-cyan-400" />
            NetSentry SecOps          </h1>
          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest font-mono">SecOps Dashboard v3.1</p>
        </div>
        
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
           <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={LayoutDashboard} label="Dashboard" />
           <NavButton active={activeTab === 'targets'} onClick={() => setActiveTab('targets')} icon={Database} label="Target Library" />
           <NavButton active={activeTab === 'scan'} onClick={() => setActiveTab('scan')} icon={Activity} label="Scanner & Discovery" />
           <NavButton active={activeTab === 'nmap'} onClick={() => setActiveTab('nmap')} icon={Radar} label="Nmap Scanner" />
           <NavButton active={activeTab === 'exploit'} onClick={() => setActiveTab('exploit')} icon={Bug} label="Exploit Scanner" />
           <NavButton active={activeTab === 'brute'} onClick={() => setActiveTab('brute')} icon={ShieldAlert} label="Penetration Test" />
           <NavButton active={activeTab === 'files'} onClick={() => setActiveTab('files')} icon={FolderOpen} label="File Manager" />
           <NavButton active={activeTab === 'results'} onClick={() => setActiveTab('results')} icon={Server} label="Results & Audit" />
           <div className="my-2 border-t border-slate-800 mx-3"></div>
           <NavButton active={activeTab === 'proxy'} onClick={() => setActiveTab('proxy')} icon={Network} label="Proxy Manager" />
           <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={Cog} label="System Settings" />
           <NavButton active={activeTab === 'about'} onClick={() => setActiveTab('about')} icon={BookOpen} label="Docs & About" />
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
           {/* <div className={`flex flex-col gap-2 p-3 rounded-lg border transition-all ${useRealAgent ? 'bg-indigo-900/20 border-indigo-500/50' : 'bg-slate-800/50 border-slate-700'}`}>
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 flex items-center gap-2">
                        <Cpu className="w-3 h-3" />
                        {useRealAgent ? 'REAL AGENT' : 'SIMULATION'}
                    </span>
                    <button 
                        onClick={() => setUseRealAgent(!useRealAgent)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${useRealAgent ? 'bg-indigo-500' : 'bg-slate-600'}`}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 transition-transform ${useRealAgent ? 'left-4.5' : 'left-0.5'}`} />
                    </button>
                </div>
                {useRealAgent && (
                    <div className="flex items-center gap-2 text-[10px]">
                        <span className={`w-2 h-2 rounded-full ${agentOnline ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`}></span>
                        <span className={agentOnline ? 'text-emerald-400' : 'text-red-400'}>
                            {agentOnline ? 'ONLINE (SQLite)' : 'OFFLINE (Run server.js)'}
                        </span>
                    </div>
                )}
           </div> */}
           
           <button 
             onClick={handleLogout}
             className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-slate-500 hover:bg-red-900/20 hover:text-red-400 transition-colors border border-transparent hover:border-red-900/30"
             title="Terminate Session"
           >
             <LogOut className="w-4 h-4" />
             Terminate
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Top Bar */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-6 backdrop-blur-sm">
           <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className={`w-2 h-2 rounded-full ${isScanning ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`}></span>
              {isScanning ? 'SCANNING IN PROGRESS...' : 'System Online'}
              <span className="mx-2 text-slate-600">|</span>
              <span className="font-mono text-xs">{new Date().toISOString().split('T')[0]}</span>
              {useRealAgent && !agentOnline && (
                  <span className="ml-4 px-2 py-0.5 rounded bg-red-900/50 border border-red-500 text-red-200 text-xs font-bold animate-pulse">
                      AGENT CONNECTION FAILED
                  </span>
              )}
           </div>
           
<div className="flex items-center gap-4">
  <div className="text-right hidden md:block">
    <div className="text-sm font-semibold text-white">
      {currentUser?.fullName}
    </div>

    <div className="text-[11px] text-cyan-400 uppercase tracking-wider">
      {currentUser?.role}
    </div>
  </div>

  <div
    className="
      relative
      h-11 w-11
      rounded-full
      overflow-hidden
      border border-cyan-400/30
      bg-black/40
      backdrop-blur-md
      shadow-[0_0_18px_rgba(34,211,238,0.35)]
      flex items-center justify-center
      transition-all duration-300
      hover:scale-105
    "
  >
    <img
      src="logos/netsentry.png"
      alt="NetSentry"
      className="
        h-full w-full
        object-cover
      "
    />
  </div>
</div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scroll-smooth">
          
          {activeTab === 'dashboard' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <StatsCard title="Total Scans" value={stats.total} icon={Server} color="text-slate-400" />
                      <StatsCard title="Active Proxies" value={proxies.filter(p => p.status === 'active').length} icon={Network} color="text-purple-400" subtext={`${proxies.length} Loaded`} />
                      <StatsCard title="Security Incidents" value={stats.failed} icon={ShieldAlert} color="text-rose-500" subtext="Failed Authentications" />
                      <StatsCard title="Avg Latency" value={`${stats.avgLatency}ms`} icon={Wifi} color="text-emerald-400" subtext="Average Response" />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2">
                          <NetworkVisualizer results={results} />
                      </div>
                      
                      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-sm">
                          <h3 className="text-sm font-semibold text-slate-300 mb-4">Protocol Distribution</h3>
                          <div className="h-48">
                              <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={protocolData}>
                                      <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                                      <Tooltip 
                                          cursor={{fill: 'transparent'}}
                                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                                      />
                                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                          {protocolData.map((entry, index) => (
                                              <Cell key={`cell-${index}`} fill={entry.color} />
                                          ))}
                                      </Bar>
                                  </BarChart>
                              </ResponsiveContainer>
                          </div>
                      </div>
                  </div>
                  
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-1 overflow-hidden shadow-lg">
                      <TerminalOutput logs={logs} />
                  </div>
              </div>
          )}

          {activeTab === 'targets' && (
             <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="flex items-center justify-between mb-2">
                 <div>
                   <h2 className="text-2xl font-bold text-white tracking-tight">Target Library</h2>
                   <p className="text-slate-500">Manage surveillance targets and asset inventory.</p>
                 </div>
                 <div className="flex bg-slate-800 rounded-lg p-1">
                     <button 
                         onClick={() => setIsBulkTargetMode(false)}
                         className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${!isBulkTargetMode ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                     >
                         Single Entry
                     </button>
                     <button 
                         onClick={() => setIsBulkTargetMode(true)}
                         className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${isBulkTargetMode ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                     >
                         <List className="w-4 h-4" /> Bulk Import
                     </button>
                 </div>
               </div>

               <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-lg">
                 {!isBulkTargetMode ? (
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="space-y-4">
                           <div>
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Friendly Name</label>
                              <input 
                                 className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none"
                                 placeholder="e.g., Production DB"
                                 value={newTarget.name}
                                 onChange={e => setNewTarget({...newTarget, name: e.target.value})}
                              />
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <div>
                                 <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Host / IP</label>
                                 <input 
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none"
                                    placeholder="192.168.1.5"
                                    value={newTarget.host}
                                    onChange={e => setNewTarget({...newTarget, host: e.target.value})}
                                 />
                              </div>
                              <div>
                                 <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Port</label>
                                 <input 
                                    type="number"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none"
                                    value={newTarget.port}
                                    onChange={e => setNewTarget({...newTarget, port: parseInt(e.target.value)})}
                                 />
                              </div>
                           </div>
                        </div>

                        <div className="space-y-4">
                           <div className="grid grid-cols-2 gap-4">
                              <div>
                                 <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Protocol</label>
                                 <select 
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none appearance-none"
                                    value={newTarget.protocol}
                                    onChange={e => setNewTarget({...newTarget, protocol: parseInt(e.target.value)})}
                                 >
                                    <option value={Protocol.FTP}>FTP (21)</option>
                                    <option value={Protocol.SFTP}>SFTP (22)</option>
                                 </select>
                              </div>
                              <div>
                                 <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Default User</label>
                                 <input 
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none"
                                    value={newTarget.username}
                                    onChange={e => setNewTarget({...newTarget, username: e.target.value})}
                                 />
                              </div>
                           </div>
                           
                           <div>
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Tags</label>
                              <div className="flex gap-2">
                                 <input 
                                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-cyan-500 outline-none"
                                    placeholder="Add tag..."
                                    value={newTagInput}
                                    onChange={e => setNewTagInput(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleAddTag()}
                                 />
                                 <button onClick={handleAddTag} className="bg-slate-800 p-2.5 rounded-lg hover:bg-slate-700"><Plus className="w-5 h-5"/></button>
                              </div>
                              <div className="flex flex-wrap gap-2 mt-2">
                                 {newTarget.tags?.map(tag => (
                                    <span key={tag} className="text-xs bg-cyan-900/30 text-cyan-400 px-2 py-1 rounded-md border border-cyan-900/50 flex items-center gap-1">
                                       {tag} <X className="w-3 h-3 cursor-pointer hover:text-white" onClick={() => removeTag(tag)}/>
                                    </span>
                                 ))}
                              </div>
                           </div>
                        </div>

                        <div className="flex flex-col justify-end">
                           <button 
                              onClick={handleSaveTarget}
                              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded-lg shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2"
                           >
                              <Save className="w-5 h-5" /> Save Target to Library
                           </button>
                        </div>
                     </div>
                 ) : (
                     <div className="space-y-4">
                         <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                             <div className="flex items-start gap-4">
                                 <div className="flex-1">
                                     <label className="text-xs text-slate-500 uppercase font-bold mb-2 block">Bulk Target List (IP:Port)</label>
                                     <textarea 
                                         value={bulkTargetText}
                                         onChange={e => setBulkTargetText(e.target.value)}
                                         className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm font-mono text-slate-300 focus:border-cyan-500 outline-none resize-none"
                                         placeholder={`192.168.1.10:21\n10.0.0.5:22\nsftp://172.16.0.2\nftp.example.com`}
                                     />
                                     <p className="text-xs text-slate-500 mt-2">
                                         Supported formats: <code className="text-cyan-500">host:port</code>, <code className="text-cyan-500">protocol://host</code>. 
                                         Default port 21 for FTP, 22 for SFTP.
                                     </p>
                                 </div>
                                 <div className="w-48 flex flex-col gap-3 pt-6">
                                     <button 
                                         onClick={handleBulkSaveTargets}
                                         disabled={!bulkTargetText.trim()}
                                         className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2"
                                     >
                                         <Upload className="w-4 h-4" /> Process List
                                     </button>
                                     <button 
                                         onClick={() => setBulkTargetText("")}
                                         className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-medium py-2 rounded-lg text-sm transition-all"
                                     >
                                         Clear
                                     </button>
                                 </div>
                             </div>
                         </div>
                     </div>
                 )}
               </div>

               {/* Target List Grid */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                 {savedTargets.map(target => (
                    <div key={target.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-cyan-500/30 transition-all group relative">
                       <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                          <button onClick={() => handleDeleteTarget(target.id)} className="text-slate-500 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                       </div>
                       
                       <div className="flex items-center gap-3 mb-3">
                          <div className={`p-2.5 rounded-lg ${target.protocol === Protocol.FTP ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                             {target.protocol === Protocol.FTP ? <Server className="w-5 h-5"/> : <Lock className="w-5 h-5"/>}
                          </div>
                          <div>
                             <h3 className="font-bold text-white leading-tight">{target.name}</h3>
                             <div className="text-xs text-slate-500 font-mono mt-0.5">{target.host}:{target.port}</div>
                          </div>
                       </div>

                       <div className="flex flex-wrap gap-1.5 mb-4 min-h-[24px]">
                          {target.tags.map(t => (
                             <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">{t}</span>
                          ))}
                       </div>

                       <div className="flex gap-2">
                          <button onClick={() => loadTargetToScan(target)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium py-2 rounded-lg flex items-center justify-center gap-1.5">
                             <Activity className="w-3 h-3" /> Scan
                          </button>
                          <button onClick={() => loadTargetToBrute(target)} className="flex-1 bg-slate-800 hover:bg-red-900/20 text-slate-300 hover:text-red-400 text-xs font-medium py-2 rounded-lg flex items-center justify-center gap-1.5">
                             <ShieldAlert className="w-3 h-3" /> Attack
                          </button>
                       </div>
                    </div>
                 ))}
                 {savedTargets.length === 0 && (
                     <div className="col-span-full py-12 text-center text-slate-600 border-2 border-dashed border-slate-800 rounded-xl">
                         <Database className="w-12 h-12 mx-auto mb-3 opacity-20" />
                         <p>Target library is empty.</p>
                     </div>
                 )}
               </div>
             </div>
          )}

          {activeTab === 'scan' && (
             <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                      <Server className="w-64 h-64" />
                   </div>
                   
                   <div className="relative z-10">
                      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                         <Search className="w-6 h-6 text-cyan-400" />
                         Target Discovery
                      </h2>

                      {/* Quick Load From DB */}
                      {savedTargets.length > 0 && (
                          <div className="mb-6 bg-slate-950/50 p-3 rounded-lg border border-slate-800 flex items-center gap-4">
                              <span className="text-xs font-bold text-cyan-500 uppercase">Quick Load:</span>
                              <div className="relative flex-1">
                                  <select 
                                    className="w-full bg-slate-900 text-slate-300 text-sm rounded px-3 py-2 border border-slate-700 outline-none appearance-none cursor-pointer"
                                    onChange={(e) => {
                                        const target = savedTargets.find(t => t.id === e.target.value);
                                        if (target) loadTargetToScan(target);
                                    }}
                                    defaultValue=""
                                  >
                                      <option value="" disabled>Select a saved target...</option>
                                      {savedTargets.map(t => (
                                          <option key={t.id} value={t.id}>{t.name} ({t.host})</option>
                                      ))}
                                  </select>
                                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                          </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                         <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-400">Target Hostname / IP</label>
                            <input 
                              type="text" 
                              value={singleHost.host}
                              onChange={e => setSingleHost({...singleHost, host: e.target.value})}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 outline-none transition-all"
                              placeholder="ftp.example.com"
                            />
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-4">
                               <label className="block text-sm font-medium text-slate-400">Port</label>
                               <input 
                                 type="number" 
                                 value={singleHost.port}
                                 onChange={e => setSingleHost({...singleHost, port: parseInt(e.target.value)})}
                                 className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500/50 outline-none transition-all"
                               />
                            </div>
                            <div className="space-y-4">
                               <label className="block text-sm font-medium text-slate-400">Protocol</label>
                               <select 
                                 value={singleHost.protocol}
                                 onChange={e => setSingleHost({...singleHost, protocol: parseInt(e.target.value)})}
                                 className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500/50 outline-none transition-all appearance-none"
                               >
                                 <option value={Protocol.FTP}>FTP (21)</option>
                                 <option value={Protocol.SFTP}>SFTP (22)</option>
                               </select>
                            </div>
                         </div>
                         <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-400">Username</label>
                            <input 
                              type="text" 
                              value={singleHost.username}
                              onChange={e => setSingleHost({...singleHost, username: e.target.value})}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500/50 outline-none transition-all"
                            />
                         </div>
                         <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-400">Password</label>
                            <input 
                              type="password" 
                              value={singleHost.password}
                              onChange={e => setSingleHost({...singleHost, password: e.target.value})}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-cyan-500/50 outline-none transition-all"
                            />
                         </div>
                      </div>

                      <div className="flex items-center gap-4 border-t border-slate-800 pt-6">
                         <button 
                           onClick={handleSingleScan}
                           disabled={isScanning}
                           className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-3 px-8 rounded-lg shadow-lg shadow-cyan-900/20 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                         >
                            {isScanning ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                            Execute Scan
                         </button>
                         
                         <div className="h-8 w-px bg-slate-800"></div>
                         
                         <label className="flex items-center gap-2 text-slate-400 hover:text-white cursor-pointer transition-colors text-sm font-medium">
                            <Upload className="w-4 h-4" />
                            <span>Import FileZilla XML</span>
                            <input type="file" accept=".xml" onChange={handleFileUpload} className="hidden" />
                         </label>
                      </div>
                   </div>
                </div>
                
                <TerminalOutput logs={logs} />
             </div>
          )}

         {activeTab === "nmap" && (
  <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl flex flex-col h-[800px]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Radar className="w-6 h-6 text-emerald-500" />
            Nmap Port Scanner
          </h2>
          <p className="text-sm text-slate-500">
            Network exploration and security auditing.
          </p>
        </div>
        <div
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            useRealAgent
              ? "bg-emerald-900/30 text-emerald-400 border border-emerald-900"
              : "bg-slate-800 text-slate-500"
          }`}
        >
          {useRealAgent ? "LIVE MODE ACTIVE" : "SIMULATION MODE"}
        </div>
      </div>

      {savedTargets && savedTargets.length > 0 && (
        <div className="mb-6 bg-slate-950/50 p-3 rounded-lg border border-slate-800 flex items-center gap-4">
          <span className="text-xs font-bold text-cyan-500 uppercase">
            Quick Load:
          </span>
          <div className="relative flex-1">
            <select
  className="w-full bg-slate-900 text-slate-300 text-sm rounded px-3 py-2 border border-slate-700 outline-none appearance-none cursor-pointer"
  onChange={(e) => {
    const selected = savedTargets.find(t => t.id === e.target.value);

    if (selected) {
      setNmapConfig(prev => ({
        ...prev,
        target: selected.host // ONLY LOAD HOST/IP
      }));
    }
  }}
  defaultValue=""
>
  <option value="" disabled>Select a saved target...</option>
  {savedTargets.map(t => (
    <option key={t.id} value={t.id}>
      {t.name} - ({t.host})
    </option>
  ))}
</select>

            <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Configuration Panel */}
        <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 space-y-6">
          <div>
            <label className="text-xs text-slate-500 uppercase font-bold mb-2 block">
              Target Hostname / IP
            </label>
            <input
              value={nmapConfig.target}
              onChange={(e) =>
                setNmapConfig({ ...nmapConfig, target: e.target.value })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-3 text-white outline-none focus:border-emerald-500 font-mono"
              placeholder="192.168.1.1"
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-slate-500 uppercase font-bold mb-2 block">
                Scan Profile
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["quick", "regular", "full"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() =>
                      setNmapConfig({ ...nmapConfig, scanType: type })
                    }
                    className={`py-2 text-xs font-bold rounded border uppercase ${
                      nmapConfig.scanType === type
                        ? "bg-emerald-600 text-white border-emerald-500"
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm text-slate-300 group-hover:text-white">
                  Detect Service Versions (-sV)
                </span>
                <div
                  onClick={() =>
                    setNmapConfig({
                      ...nmapConfig,
                      detectServiceVersion: !nmapConfig.detectServiceVersion,
                    })
                  }
                  className={`w-10 h-5 rounded-full relative transition-colors ${
                    nmapConfig.detectServiceVersion
                      ? "bg-emerald-600"
                      : "bg-slate-700"
                  }`}
                >
                  <div
                    className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${
                      nmapConfig.detectServiceVersion ? "left-6" : "left-1"
                    }`}
                  />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm text-slate-300 group-hover:text-white">
                  Detect OS (-O)
                </span>
                <div
                  onClick={() =>
                    setNmapConfig({
                      ...nmapConfig,
                      detectOS: !nmapConfig.detectOS,
                    })
                  }
                  className={`w-10 h-5 rounded-full relative transition-colors ${
                    nmapConfig.detectOS ? "bg-emerald-600" : "bg-slate-700"
                  }`}
                >
                  <div
                    className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${
                      nmapConfig.detectOS ? "left-6" : "left-1"
                    }`}
                  />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-sm text-slate-300 group-hover:text-white">
                  Aggressive Scan (-A)
                </span>
                <div
                  onClick={() =>
                    setNmapConfig({
                      ...nmapConfig,
                      aggressive: !nmapConfig.aggressive,
                    })
                  }
                  className={`w-10 h-5 rounded-full relative transition-colors ${
                    nmapConfig.aggressive ? "bg-emerald-600" : "bg-slate-700"
                  }`}
                >
                  <div
                    className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${
                      nmapConfig.aggressive ? "left-6" : "left-1"
                    }`}
                  />
                </div>
              </label>
            </div>

            <div>
              <label className="text-xs text-slate-500 uppercase font-bold mb-2 block">
                Timing Template (-T0 to -T5)
              </label>
              <input
                type="range"
                min={0}
                max={5}
                value={nmapConfig.timing}
                onChange={(e) =>
                  setNmapConfig({
                    ...nmapConfig,
                    timing: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>Paranoid (0)</span>
                <span>Normal (3)</span>
                <span>Insane (5)</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-auto">
            <button
              onClick={handleNmapScan}
              disabled={isNmapRunning}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isNmapRunning ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Radar className="w-5 h-5" />
              )}
              {isNmapRunning ? "Scanning..." : "Execute Scan"}
            </button>
            {useRealAgent && !agentOnline && (
              <p className="text-xs text-center text-amber-500 mt-2">
                Running in offline simulation mode
              </p>
            )}
          </div>
        </div>

        {/* Output Terminal */}
        <div className="col-span-2 bg-black rounded-lg border border-slate-700 p-4 font-mono text-xs md:text-sm text-green-400 overflow-hidden flex flex-col relative shadow-inner">
          <div className="absolute top-2 right-4 text-slate-700 text-xs font-bold select-none">
            NMAP_STDOUT
          </div>
          <div className="flex-1 overflow-auto custom-scrollbar whitespace-pre-wrap">
            {nmapOutput || (
              <span className="text-slate-600 italic">
                // Ready to scan. Configure settings and click Execute.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
)}


          {activeTab === 'exploit' && (
              <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl">
                      <div className="flex items-center justify-between mb-6">
                          <div>
                              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                  <Bug className="w-6 h-6 text-red-500" />
                                  Vulnerability Scanner
                              </h2>
                              <p className="text-slate-400 text-sm mt-1">Fingerprint service versions and query global Exploit-DB/CVE records.</p>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-xs font-bold ${useRealAgent ? 'bg-red-900/30 text-red-400 border border-red-900' : 'bg-slate-800 text-slate-500'}`}>
                              {useRealAgent ? 'LIVE MODE ACTIVE' : 'SIMULATION MODE'}
                          </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                          <div className="space-y-4">
                              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                                  <label className="text-xs text-slate-500 uppercase font-bold mb-2 flex justify-between">
                                      Target Host
                                      <select 
                                         className="bg-slate-900 text-xs text-cyan-500 border-none outline-none cursor-pointer"
                                         onChange={(e) => {
                                             const t = savedTargets.find(tg => tg.id === e.target.value);
                                             if (t) setExploitTarget({ host: t.host, port: t.port });
                                         }}
                                      >
                                          <option value="">Load from Library...</option>
                                          {savedTargets.map(t => (
                                              <option key={t.id} value={t.id}>{t.name} ({t.host})</option>
                                          ))}
                                      </select>
                                  </label>
                                  <input 
                                      value={exploitTarget.host}
                                      onChange={e => setExploitTarget({...exploitTarget, host: e.target.value})}
                                      className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white outline-none focus:border-red-500 mb-3"
                                  />
                                  <div className="flex gap-2">
                                      <input 
                                          value={exploitTarget.port}
                                          type="number"
                                          onChange={e => setExploitTarget({...exploitTarget, port: parseInt(e.target.value)})}
                                          className="w-24 bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white outline-none focus:border-red-500"
                                      />
                                      <button 
                                          onClick={handleScanForExploits}
                                          disabled={isScanning}
                                          className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded shadow-lg shadow-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                      >
                                          {isScanning ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Search className="w-4 h-4" />}
                                          Scan Target
                                      </button>
                                  </div>
                              </div>
                              
                              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 min-h-[120px] flex flex-col justify-center items-center text-center">
                                  <div className="text-xs text-slate-500 uppercase font-bold mb-1">Service Fingerprint</div>
                                  {detectedBanner ? (
                                      <div className="font-mono text-cyan-400 text-lg break-all">{detectedBanner}</div>
                                  ) : (
                                      <div className="text-slate-600 italic">No banner detected yet...</div>
                                  )}
                                  {useRealAgent && !agentOnline && <div className="text-xs text-red-400 mt-2">Agent Offline - Using Local Mock DB</div>}
                              </div>
                          </div>

                          <div className="bg-black rounded-lg border border-slate-800 p-4 font-mono text-xs overflow-y-auto h-[260px] custom-scrollbar">
                              <div className="text-slate-500 border-b border-slate-800 pb-2 mb-2">SCAN_LOG_OUTPUT</div>
                              {logs.slice(-10).map(log => (
                                  <div key={log.id} className="mb-1">
                                      <span className="text-slate-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                                      <span className={log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-green-400' : 'text-slate-300'}>
                                          {log.message}
                                      </span>
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div className="border-t border-slate-800 pt-6">
                          <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                              {isSearchingVulns ? <RefreshCw className="w-4 h-4 animate-spin text-blue-400"/> : <ShieldAlert className="w-4 h-4 text-orange-400" />}
                              Identified Vulnerabilities
                              <span className="text-xs font-normal text-slate-500 ml-2 bg-slate-800 px-2 py-0.5 rounded-full">{vulnerabilities.length} Found</span>
                          </h3>
                          
                          <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                              {vulnerabilities.length === 0 ? (
                                  <div className="text-center py-10 border-2 border-dashed border-slate-800 rounded-lg text-slate-600">
                                      No vulnerabilities found or scan not initiated.
                                  </div>
                              ) : (
                                  vulnerabilities.map((vuln, i) => (
                                      <div key={i} className="bg-slate-950 border border-slate-800 p-4 rounded-lg hover:border-red-900/50 transition-colors group">
                                          <div className="flex justify-between items-start mb-2">
                                              <div>
                                                  <div className="flex items-center gap-2 mb-1">
                                                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                                          vuln.severity === 'Critical' ? 'bg-red-900 text-red-200' : 
                                                          vuln.severity === 'High' ? 'bg-orange-900 text-orange-200' : 
                                                          'bg-blue-900 text-blue-200'
                                                      }`}>
                                                          {vuln.severity.toUpperCase()}
                                                      </span>
                                                      <span className="text-slate-400 text-xs font-mono">{vuln.cve || vuln.id}</span>
                                                  </div>
                                                  <h4 className="font-bold text-slate-200">{vuln.name}</h4>
                                              </div>
                                              <button 
                                                  onClick={() => handleLaunchExploit(vuln)}
                                                  className="bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-2"
                                              >
                                                  {vuln.link ? <ExternalLink className="w-3 h-3"/> : <Terminal className="w-3 h-3" />}
                                                  {vuln.link ? 'View Exploit-DB' : 'Launch Exploit'}
                                              </button>
                                          </div>
                                          <p className="text-sm text-slate-500 line-clamp-2 mb-2">{vuln.description}</p>
                                          {vuln.affectedVersions.length > 0 && (
                                              <div className="text-xs text-slate-600 mt-2">
                                                  Affected: {vuln.affectedVersions.join(', ')}
                                              </div>
                                          )}
                                      </div>
                                  ))
                              )}
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'brute' && (
             <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="bg-slate-900 border border-red-900/30 rounded-xl p-8 shadow-xl relative overflow-hidden">
                   <div className="absolute inset-0 bg-red-900/5 pointer-events-none"></div>
                   <div className="relative z-10">
                      <div className="flex items-center justify-between mb-6">
                         <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                            <ShieldAlert className="w-6 h-6 text-red-500" />
                            Penetration Testing
                         </h2>
                         <div className="flex items-center gap-3">
                             <button 
                                onClick={() => setShowAdvancedBrute(!showAdvancedBrute)}
                                className={`p-2 rounded hover:bg-slate-800 transition-colors ${showAdvancedBrute ? 'text-red-400 bg-red-900/20' : 'text-slate-500'}`}
                                title="Toggle Evasion Settings"
                             >
                                 <Sliders className="w-5 h-5" />
                             </button>
                             <span className="px-3 py-1 rounded-full bg-red-900/30 text-red-400 text-xs font-mono border border-red-900/50">AUTHORIZED USE ONLY</span>
                         </div>
                      </div>
                      
                      <div className="bg-black/40 rounded-lg p-4 mb-4 border border-red-900/20">
                         <div className="flex items-center justify-between mb-2">
                             <label className="block text-xs text-red-400 uppercase tracking-wide font-bold">Target Vector</label>
                             {savedTargets.length > 0 && (
                                 <div className="relative">
                                     <select 
                                         className="bg-slate-900 text-xs text-red-400 border border-red-900/40 rounded px-3 py-1 outline-none cursor-pointer hover:border-red-500 appearance-none pr-8"
                                         onChange={(e) => {
                                             const t = savedTargets.find(tg => tg.id === e.target.value);
                                             if (t) {
                                                 setBruteConfig(prev => ({
                                                     ...prev,
                                                     targetHost: t.host,
                                                     targetPort: t.port,
                                                     protocol: t.protocol
                                                 }));
                                                 addLog('info', `Loaded target for attack: ${t.name}`);
                                             }
                                         }}
                                         defaultValue=""
                                     >
                                         <option value="" disabled>Load from Library...</option>
                                         {savedTargets.map(t => (
                                             <option key={t.id} value={t.id}>{t.name} ({t.host})</option>
                                         ))}
                                     </select>
                                     <ChevronDown className="w-3 h-3 text-red-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                                 </div>
                             )}
                         </div>
                         <div className="flex flex-col sm:flex-row gap-4">
                            <input 
                               value={bruteConfig.targetHost}
                               onChange={e => setBruteConfig({...bruteConfig, targetHost: e.target.value})}
                               className="flex-1 bg-transparent border-b border-red-900/50 text-xl font-mono text-white focus:border-red-500 outline-none py-1 placeholder-slate-700" 
                               placeholder="Target IP"
                            />
                            <div className="w-full sm:w-24 bg-transparent border-b border-red-900/50 text-xl font-mono text-white flex items-center">
                               <span className="text-slate-500 mr-2 text-sm">PORT:</span>
                               <input 
                                 type="number"
                                 value={bruteConfig.targetPort}
                                 onChange={e => setBruteConfig({...bruteConfig, targetPort: parseInt(e.target.value)})}
                                 className="bg-transparent w-full outline-none"
                               />
                            </div>
                            <select 
                                 value={bruteConfig.protocol}
                                 onChange={e => setBruteConfig({...bruteConfig, protocol: parseInt(e.target.value)})}
                                 className="bg-transparent border-b border-red-900/50 text-xl font-mono text-white focus:border-red-500 outline-none py-1 appearance-none"
                               >
                                 <option value={Protocol.FTP} className="bg-slate-900">FTP</option>
                                 <option value={Protocol.SFTP} className="bg-slate-900">SFTP</option>
                            </select>
                         </div>
                      </div>

                      {/* Advanced Evasion Settings */}
                      {showAdvancedBrute && (
                          <div className="mb-6 bg-slate-950/60 border border-slate-800 rounded-lg p-4 animate-in fade-in slide-in-from-top-2">
                             <h3 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                                <Settings className="w-3 h-3" /> Stealth & Evasion Configuration
                             </h3>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                    <label className="block text-xs text-slate-500 mb-1">Delay per Attempt (ms)</label>
                                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded px-3 py-2">
                                        <Clock className="w-4 h-4 text-purple-400" />
                                        <input 
                                            type="number"
                                            value={bruteConfig.delayMs}
                                            onChange={(e) => setBruteConfig({...bruteConfig, delayMs: parseInt(e.target.value) || 0})}
                                            className="bg-transparent w-full text-sm outline-none text-slate-200"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs text-slate-500 mb-1">Jitter/Randomness (ms)</label>
                                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded px-3 py-2">
                                        <Zap className="w-4 h-4 text-amber-400" />
                                        <input 
                                            type="number"
                                            value={bruteConfig.jitterMs}
                                            onChange={(e) => setBruteConfig({...bruteConfig, jitterMs: parseInt(e.target.value) || 0})}
                                            className="bg-transparent w-full text-sm outline-none text-slate-200"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <div className={`w-10 h-6 rounded-full p-1 transition-colors ${bruteConfig.stopOnBan ? 'bg-red-900' : 'bg-slate-700'}`}>
                                            <div className={`w-4 h-4 rounded-full bg-white transform transition-transform ${bruteConfig.stopOnBan ? 'translate-x-4' : 'translate-x-0'}`} />
                                            <input 
                                                type="checkbox" 
                                                checked={bruteConfig.stopOnBan}
                                                onChange={(e) => setBruteConfig({...bruteConfig, stopOnBan: e.target.checked})}
                                                className="hidden" 
                                            />
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-slate-300">IDS/Ban Detection</div>
                                            <div className="text-xs text-slate-500">Auto-stop on connection refusal</div>
                                        </div>
                                    </label>
                                </div>
                             </div>
                          </div>
                      )}

                      {/* Dictionary Management Toolbar */}
                      <div className="mb-4 bg-slate-950/50 border border-slate-800 p-3 rounded-lg flex flex-wrap gap-3 items-center">
                          <span className="text-xs font-bold text-slate-500 uppercase mr-2">Dictionary Manager:</span>
                          
                          <select 
                            onChange={(e) => handlePresetLoad(e.target.value as any)}
                            className="bg-slate-800 text-slate-300 text-xs rounded px-2 py-1.5 border border-slate-700 outline-none hover:border-slate-500"
                            defaultValue=""
                          >
                             <option value="" disabled>Load Preset...</option>
                             <option value="default">Default Credentials</option>
                             <option value="iot">IoT / Embedded</option>
                             <option value="top100">Top 100 Common</option>
                          </select>

                          <div className="h-4 w-px bg-slate-700 mx-1"></div>

                          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 cursor-pointer border border-slate-700 transition-colors">
                              <FileText className="w-3 h-3" />
                              Import User List
                              <input type="file" className="hidden" onChange={(e) => handleListUpload(e, 'usernames')} />
                          </label>

                          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 cursor-pointer border border-slate-700 transition-colors">
                              <Lock className="w-3 h-3" />
                              Import Pass List
                              <input type="file" className="hidden" onChange={(e) => handleListUpload(e, 'passwords')} />
                          </label>

                          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-900/30 hover:bg-purple-900/50 rounded text-xs text-purple-300 cursor-pointer border border-purple-800 transition-colors" title="Format: user:pass">
                              <FolderOpen className="w-3 h-3" />
                              Import Combo List
                              <input type="file" className="hidden" onChange={handleComboUpload} />
                          </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                         <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 relative group">
                            <div className="text-xs text-slate-500 mb-2 flex justify-between items-center">
                               <span className="font-bold flex items-center gap-2"><Server className="w-3 h-3" /> USER_LIST</span>
                               <div className="flex items-center gap-2">
                                  <span>{bruteConfig.usernames.length} ENTRIES</span>
                                  <button onClick={() => downloadList(bruteConfig.usernames, 'user_list.txt')} className="hover:text-cyan-400"><Save className="w-3 h-3" /></button>
                               </div>
                            </div>
                            <textarea
                               className="w-full h-48 bg-transparent text-sm font-mono text-slate-300 resize-none outline-none custom-scrollbar border-l-2 border-slate-800 pl-2 focus:border-cyan-500/50 transition-colors"
                               value={bruteConfig.usernames.join('\n')}
                               onChange={(e) => setBruteConfig({...bruteConfig, usernames: e.target.value.split('\n')})}
                               placeholder="root&#10;admin&#10;user"
                            />
                         </div>
                         <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 relative group">
                            <div className="text-xs text-slate-500 mb-2 flex justify-between items-center">
                               <span className="font-bold flex items-center gap-2"><Lock className="w-3 h-3" /> PASS_LIST</span>
                               <div className="flex items-center gap-2">
                                  <span>{bruteConfig.passwords.length} ENTRIES</span>
                                  <button onClick={() => downloadList(bruteConfig.passwords, 'pass_list.txt')} className="hover:text-cyan-400"><Save className="w-3 h-3" /></button>
                               </div>
                            </div>
                            <textarea
                               className="w-full h-48 bg-transparent text-sm font-mono text-slate-300 resize-none outline-none custom-scrollbar border-l-2 border-slate-800 pl-2 focus:border-red-500/50 transition-colors"
                               value={bruteConfig.passwords.join('\n')}
                               onChange={(e) => setBruteConfig({...bruteConfig, passwords: e.target.value.split('\n')})}
                               placeholder="password&#10;123456&#10;admin123"
                            />
                         </div>
                      </div>

                      <button 
                        onClick={isScanning ? handleStopScan : handleBruteForce}
                        className={`w-full font-bold py-4 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all uppercase tracking-widest ${
                          isScanning 
                            ? 'bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer' 
                            : 'bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white shadow-red-900/30'
                        }`}
                      >
                         {isScanning ? (
                            <>
                               <X className="w-5 h-5" />
                               Abort Simulation
                            </>
                         ) : (
                            <>
                               <ShieldAlert className="w-5 h-5" />
                               Launch Attack Simulation
                            </>
                         )}
                      </button>
                   </div>
                </div>
                <TerminalOutput logs={logs} />
             </div>
          )}


          {activeTab === 'files' && (
              <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl flex flex-col h-[700px]">
                      <div className="flex items-center justify-between mb-6">
                          <h2 className="text-lg font-bold text-white flex items-center gap-2">
                              <FolderOpen className="w-5 h-5 text-blue-400" />
                              Remote File Manager
                          </h2>
                          <div className="flex items-center gap-2 text-xs">
                               <span className={useRealAgent && agentOnline ? "text-emerald-400" : "text-amber-500"}>
                                   {useRealAgent && agentOnline ? "● Live Agent Connection" : "● Simulation Mode"}
                               </span>
                          </div>
                      </div>
                      
                      {/* Connection Bar */}
                      <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 flex flex-wrap gap-4 items-end mb-4">
                          <div className="flex-1 min-w-[150px]">
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Host</label>
                              <input 
                                  value={fileManagerConfig.host}
                                  onChange={e => setFileManagerConfig({...fileManagerConfig, host: e.target.value})}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                              />
                          </div>
                          <div className="w-24">
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Protocol</label>
                              <select 
                                  value={fileManagerConfig.protocol}
                                  onChange={e => setFileManagerConfig({...fileManagerConfig, protocol: parseInt(e.target.value)})}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500 appearance-none"
                              >
                                  <option value={Protocol.FTP}>FTP</option>
                                  <option value={Protocol.SFTP}>SFTP</option>
                              </select>
                          </div>
                          <div className="w-20">
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Port</label>
                              <input 
                                  value={fileManagerConfig.port}
                                  onChange={e => setFileManagerConfig({...fileManagerConfig, port: parseInt(e.target.value)})}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                              />
                          </div>
                          <div className="w-32">
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">User</label>
                              <input 
                                  value={fileManagerConfig.user}
                                  onChange={e => setFileManagerConfig({...fileManagerConfig, user: e.target.value})}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                              />
                          </div>
                          <div className="w-32">
                              <label className="text-xs text-slate-500 uppercase font-bold mb-1 block">Pass</label>
                              <input 
                                  type="password"
                                  value={fileManagerConfig.pass}
                                  onChange={e => setFileManagerConfig({...fileManagerConfig, pass: e.target.value})}
                                  className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500"
                              />
                          </div>
                          <button 
                              onClick={() => handleListFiles('/')}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-6 rounded shadow-lg shadow-blue-900/20 h-[38px] transition-all"
                          >
                              Connect
                          </button>
                      </div>

                      {/* File Browser */}
                      <div className="flex-1 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden flex flex-col">
                          {/* Breadcrumb */}
                          <div className="bg-slate-900 p-2 border-b border-slate-800 flex items-center gap-2 text-sm font-mono text-slate-300">
                              <span className="text-blue-400 font-bold">REMOTE:</span>
                              <div className="flex items-center gap-1">
                                  <span onClick={() => handleListFiles('/')} className="cursor-pointer hover:text-white">/</span>
                                  {currentPath.split('/').filter(Boolean).map((part, index, arr) => (
                                      <React.Fragment key={index}>
                                          <span className="text-slate-600">/</span>
                                          <span 
                                              className="cursor-pointer hover:text-white hover:underline"
                                              onClick={() => {
                                                  // Reconstruct path up to this point
                                                  const newPath = '/' + arr.slice(0, index + 1).join('/');
                                                  handleListFiles(newPath);
                                              }}
                                          >
                                              {part}
                                          </span>
                                      </React.Fragment>
                                  ))}
                              </div>
                          </div>

                          {/* List */}
                          <div className="flex-1 overflow-auto custom-scrollbar relative">
                              {isLoadingFiles && (
                                  <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center z-10">
                                      <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                                  </div>
                              )}
                              
                              <table className="w-full text-left text-sm text-slate-400">
                                  <thead className="bg-slate-900 text-xs uppercase font-medium text-slate-500 sticky top-0">
                                      <tr>
                                          <th className="px-4 py-2">Name</th>
                                          <th className="px-4 py-2 w-24">Size</th>
                                          <th className="px-4 py-2 w-48">Date</th>
                                          <th className="px-4 py-2 w-32">Perms</th>
                                          <th className="px-4 py-2 w-20 text-right">Action</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-800">
                                      {currentPath !== '/' && (
                                          <tr 
                                              className="hover:bg-slate-800/50 cursor-pointer"
                                              onClick={() => {
                                                  const parts = currentPath.split('/').filter(Boolean);
                                                  parts.pop();
                                                  handleListFiles(parts.length > 0 ? '/' + parts.join('/') : '/');
                                              }}
                                          >
                                              <td className="px-4 py-2 flex items-center gap-2 text-slate-300">
                                                  <div className="w-5 h-5 flex items-center justify-center"><ArrowUp className="w-4 h-4 text-slate-500"/></div>
                                                  ..
                                              </td>
                                              <td className="px-4 py-2">-</td>
                                              <td className="px-4 py-2">-</td>
                                              <td className="px-4 py-2">-</td>
                                              <td className="px-4 py-2"></td>
                                          </tr>
                                      )}
                                      {fileList.map((file, idx) => (
                                          <tr key={idx} className="hover:bg-slate-800/50 group">
                                              <td className="px-4 py-2">
                                                  <div 
                                                      className="flex items-center gap-2 cursor-pointer text-slate-200"
                                                      onClick={() => {
                                                          if (file.type === 'd') {
                                                              const newPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;
                                                              handleListFiles(newPath);
                                                          }
                                                      }}
                                                  >
                                                      {file.type === 'd' ? <Folder className="w-4 h-4 text-amber-400 fill-amber-400/20" /> : <FileText className="w-4 h-4 text-slate-500" />}
                                                      <span className={file.type === 'd' ? 'font-bold' : ''}>{file.name}</span>
                                                  </div>
                                              </td>
                                              <td className="px-4 py-2 font-mono text-xs text-slate-500">
                                                  {file.type === 'd' ? '-' : (file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`)}
                                              </td>
                                              <td className="px-4 py-2 text-xs text-slate-500">{new Date(file.date).toLocaleString()}</td>
                                              <td className="px-4 py-2 text-xs font-mono text-slate-600">{file.permissions || 'N/A'}</td>
                                              <td className="px-4 py-2 text-right">
                                                  {file.type !== 'd' && (
                                                      <button 
                                                          onClick={() => addLog('success', `Simulating download of ${file.name}...`)}
                                                          className="text-slate-600 hover:text-cyan-400 transition-colors"
                                                          title="Download"
                                                      >
                                                          <Download className="w-4 h-4" />
                                                      </button>
                                                  )}
                                              </td>
                                          </tr>
                                      ))}
                                      {fileList.length === 0 && !isLoadingFiles && (
                                          <tr><td colSpan={5} className="text-center py-8 text-slate-600 italic">Empty directory or not connected.</td></tr>
                                      )}
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'results' && (
             <div className="h-full flex flex-col space-y-4 animate-in fade-in duration-300">
                {/* Modal Detail View */}
                {selectedResult && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setSelectedResult(null)}>
                        <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                            <div className="p-6 border-b border-slate-800 flex justify-between items-start sticky top-0 bg-slate-900 z-10">
                                <div>
                                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                        {selectedResult.status === 'success' ? <CheckCircle className="text-emerald-400"/> : <XCircle className="text-rose-400"/>}
                                        Scan Details
                                    </h2>
                                    <p className="text-slate-500 text-sm mt-1 font-mono">{selectedResult.id}</p>
                                </div>
                                <button onClick={() => setSelectedResult(null)} className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"><X className="w-5 h-5"/></button>
                            </div>
                            <div className="p-6 space-y-6">
                                {/* Grid of info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2"><Server className="w-4 h-4"/> Target Configuration</h3>
                                        <div className="bg-slate-950 rounded-lg p-3 border border-slate-800 text-sm space-y-2">
                                            <div className="flex justify-between"><span className="text-slate-500">Host</span> <span className="text-white font-mono">{selectedResult.serverConfig.host}</span></div>
                                            <div className="flex justify-between"><span className="text-slate-500">Port</span> <span className="text-white font-mono">{selectedResult.serverConfig.port}</span></div>
                                            <div className="flex justify-between"><span className="text-slate-500">Protocol</span> <span className="text-white">{selectedResult.serverConfig.protocol === Protocol.FTP ? 'FTP' : 'SFTP'}</span></div>
                                            <div className="flex justify-between"><span className="text-slate-500">User</span> <span className="text-white font-mono">{selectedResult.serverConfig.username}</span></div>
                                            <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-800">
                                                <span className="text-slate-500">Password</span> 
                                                <span className="text-slate-200 font-mono bg-slate-800 px-2 rounded select-all">{selectedResult.serverConfig.password || '<empty>'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2"><Clock className="w-4 h-4"/> Timing & Latency</h3>
                                        <div className="bg-slate-950 rounded-lg p-3 border border-slate-800 text-sm space-y-2">
                                             <div className="flex justify-between"><span className="text-slate-500">Timestamp</span> <span className="text-white">{new Date(selectedResult.timestamp).toLocaleString()}</span></div>
                                             <div className="flex justify-between"><span className="text-slate-500">Total Time</span> <span className={selectedResult.connectionTimeMs > 1000 ? 'text-amber-400' : 'text-emerald-400'}>{selectedResult.connectionTimeMs}ms</span></div>
                                             <div className="flex justify-between"><span className="text-slate-500">Auth Time</span> <span className="text-slate-300">{selectedResult.authTimeMs}ms</span></div>
                                             <div className="flex justify-between"><span className="text-slate-500">Proxy Used</span> <span className="text-slate-300">{selectedResult.usedProxy ? 'Yes' : 'No'}</span></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                     <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2"><Activity className="w-4 h-4"/> Result Message</h3>
                                     <div className={`p-3 rounded-lg border text-sm font-mono ${selectedResult.status === 'success' ? 'bg-emerald-900/10 border-emerald-900/30 text-emerald-400' : 'bg-rose-900/10 border-rose-900/30 text-rose-400'}`}>
                                         {selectedResult.message}
                                     </div>
                                </div>

                                {selectedResult.banner && (
                                    <div className="space-y-2">
                                        <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2"><Terminal className="w-4 h-4"/> Server Banner</h3>
                                        <div className="p-3 bg-black rounded-lg border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap">
                                            {selectedResult.banner}
                                        </div>
                                    </div>
                                )}
                                
                                {selectedResult.features && selectedResult.features.length > 0 && (
                                     <div className="space-y-2">
                                        <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2"><Cpu className="w-4 h-4"/> Detected Features</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedResult.features.map((f, i) => (
                                                <span key={i} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-300">{f}</span>
                                            ))}
                                        </div>
                                     </div>
                                )}
                            </div>
                             <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end">
                                <button onClick={() => setSelectedResult(null)} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors">Close Details</button>
                             </div>
                        </div>
                    </div>
                )}

                <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-lg flex-1 flex flex-col overflow-hidden">
                   {/* Table Toolbar */}
                   <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-900/80 backdrop-blur">
                      <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                         <FileCheck className="w-5 h-5 text-purple-400" />
                         Audit Log
                      </h2>
                      
                      <div className="flex items-center gap-3 flex-wrap justify-end">
                         <div className="relative">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input 
                               value={filterText}
                               onChange={(e) => setFilterText(e.target.value)}
                               placeholder="Filter host/user..." 
                               className="bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-1.5 text-sm focus:ring-1 focus:ring-purple-500 outline-none w-48"
                            />
                         </div>
                         <select 
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value as any)}
                            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-sm outline-none cursor-pointer hover:border-slate-600"
                         >
                            <option value="all">All Status</option>
                            <option value="success">Success</option>
                            <option value="failed">Failed</option>
                         </select>
                         <select 
                            value={filterProtocol}
                            onChange={(e) => setFilterProtocol(e.target.value as any)}
                            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-sm outline-none cursor-pointer hover:border-slate-600"
                         >
                            <option value="all">All Proto</option>
                            <option value="ftp">FTP</option>
                            <option value="sftp">SFTP</option>
                         </select>

                         <div className="flex items-center gap-1 border-l border-slate-700 pl-3 ml-1">
                            <span className="text-xs text-slate-500 font-mono mr-1">EXPORT:</span>
                            <button onClick={() => handleExport('csv')} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded border border-slate-700">CSV</button>
                            <button onClick={() => handleExport('json')} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded border border-slate-700">JSON</button>
                            <button onClick={() => handleExport('xml')} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded border border-slate-700">XML</button>
                         </div>

                         <button 
                            onClick={handleClearHistory}
                            className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg border border-red-900/30 transition-colors"
                            title="Clear History"
                         >
                            <Trash2 className="w-4 h-4" />
                         </button>
                      </div>
                   </div>

                   {/* Table */}
                   <div className="flex-1 overflow-auto">
                      <table className="w-full text-left text-sm text-slate-400">
                        <thead className="bg-slate-950 text-slate-500 uppercase text-xs font-medium sticky top-0 z-10 shadow-sm">
                           <tr>
                              <th 
                                className="px-6 py-4 font-semibold tracking-wider cursor-pointer hover:bg-slate-900 transition-colors select-none group"
                                onClick={() => handleSort('timestamp')}
                              >
                                  <div className="flex items-center gap-2">
                                    Timestamp
                                    <span className="text-slate-600 group-hover:text-slate-400">
                                        {sortConfig.key === 'timestamp' ? (
                                            sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-cyan-500" /> : <ArrowDown className="w-3 h-3 text-cyan-500" />
                                        ) : <ArrowUpDown className="w-3 h-3" />}
                                    </span>
                                  </div>
                              </th>
                              <th 
                                className="px-6 py-4 font-semibold tracking-wider cursor-pointer hover:bg-slate-900 transition-colors select-none group"
                                onClick={() => handleSort('host')}
                              >
                                  <div className="flex items-center gap-2">
                                    Host & Location
                                    <span className="text-slate-600 group-hover:text-slate-400">
                                        {sortConfig.key === 'host' ? (
                                            sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-cyan-500" /> : <ArrowDown className="w-3 h-3 text-cyan-500" />
                                        ) : <ArrowUpDown className="w-3 h-3" />}
                                    </span>
                                  </div>
                              </th>
                              <th 
                                className="px-6 py-4 font-semibold tracking-wider cursor-pointer hover:bg-slate-900 transition-colors select-none group"
                                onClick={() => handleSort('user')}
                              >
                                  <div className="flex items-center gap-2">
                                    Identity
                                    <span className="text-slate-600 group-hover:text-slate-400">
                                        {sortConfig.key === 'user' ? (
                                            sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-cyan-500" /> : <ArrowDown className="w-3 h-3 text-cyan-500" />
                                        ) : <ArrowUpDown className="w-3 h-3" />}
                                    </span>
                                  </div>
                              </th>
                              <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                              <th 
                                className="px-6 py-4 font-semibold tracking-wider cursor-pointer hover:bg-slate-900 transition-colors select-none group"
                                onClick={() => handleSort('connectionTimeMs')}
                              >
                                  <div className="flex items-center gap-2">
                                    Details & Latency
                                    <span className="text-slate-600 group-hover:text-slate-400">
                                        {sortConfig.key === 'connectionTimeMs' ? (
                                            sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-cyan-500" /> : <ArrowDown className="w-3 h-3 text-cyan-500" />
                                        ) : <ArrowUpDown className="w-3 h-3" />}
                                    </span>
                                  </div>
                              </th>
                              <th className="px-6 py-4 font-semibold tracking-wider text-right">Action</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                           {processedResults.length === 0 ? (
                              <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-600">No records found matching filters.</td></tr>
                           ) : (
                              processedResults.map((r) => (
                                 <tr 
                                    key={r.id} 
                                    className="hover:bg-slate-800/50 transition-colors group cursor-pointer"
                                    onClick={() => setSelectedResult(r)}
                                 >
                                    <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-slate-500">
                                       {new Date(r.timestamp).toLocaleTimeString()}
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="text-white font-medium flex items-center gap-2">
                                          {r.serverConfig.host}
                                          {r.usedProxy && (
                                            <span title="Routed via Proxy">
                                              <Globe className="w-3 h-3 text-amber-500" />
                                            </span>
                                          )}
                                       </div>
                                       <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                          <span className="text-[10px] bg-slate-800 px-1 rounded text-slate-400">{r.geo?.code || 'UNK'}</span>
                                          {r.serverConfig.protocol === Protocol.FTP ? 'FTP:21' : 'SFTP:22'}
                                       </div>
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="font-mono text-xs">{r.serverConfig.username}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                       <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                          r.status === 'success' 
                                             ? 'bg-emerald-900/20 text-emerald-400 border-emerald-900/30' 
                                             : 'bg-rose-900/20 text-rose-400 border-rose-900/30'
                                       }`}>
                                          {r.status === 'success' ? 'CONNECTED' : 'FAILED'}
                                       </span>
                                    </td>
                                    <td className="px-6 py-4 text-xs font-mono">
                                       <div className="flex items-center justify-between">
                                          <span className={r.status === 'success' ? 'text-slate-400' : 'text-rose-400'}>
                                             {r.connectionTimeMs}ms - {r.message}
                                          </span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                       <button 
                                          onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedResult(r);
                                          }}
                                          className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-cyan-400 rounded-lg border border-slate-800 transition-colors"
                                          title="View Full Details"
                                       >
                                           <Eye className="w-4 h-4" />
                                       </button>
                                    </td>
                                 </tr>
                              ))
                           )}
                        </tbody>
                      </table>
                   </div>
                </div>
             </div>
          )}

          {activeTab === 'proxy' && (
              <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Proxy Manager Left */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl">
                            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <Plus className="w-5 h-5 text-emerald-400" />
                                Import Proxies
                            </h2>
                            
                            {/* Import Tabs */}
                            <div className="flex bg-slate-950 p-1 rounded-lg mb-4 border border-slate-800">
                                <button 
                                  onClick={() => setProxyImportMode('paste')} 
                                  className={`flex-1 text-xs py-1.5 rounded-md transition-colors ${proxyImportMode === 'paste' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                >Paste</button>
                                <button 
                                  onClick={() => setProxyImportMode('file')} 
                                  className={`flex-1 text-xs py-1.5 rounded-md transition-colors ${proxyImportMode === 'file' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                >File</button>
                                <button 
                                  onClick={() => setProxyImportMode('api')} 
                                  className={`flex-1 text-xs py-1.5 rounded-md transition-colors ${proxyImportMode === 'api' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                                >API</button>
                            </div>

                            <div className="space-y-4">
                                {proxyImportMode === 'paste' && (
                                    <div className="animate-in fade-in">
                                        <label className="text-xs text-slate-400 uppercase font-semibold mb-2 block">Bulk List (IP:PORT)</label>
                                        <textarea 
                                            className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs focus:border-emerald-500 outline-none font-mono h-32 resize-none custom-scrollbar"
                                            placeholder={`192.168.1.1:8080\n10.0.0.1:3128`}
                                            value={proxyInputText}
                                            onChange={(e) => setProxyInputText(e.target.value)}
                                        />
                                        <button 
                                            onClick={handleImportProxies}
                                            className="w-full mt-3 bg-emerald-700 hover:bg-emerald-600 py-2 rounded text-white text-xs font-bold transition-colors"
                                        >
                                            Process & Import
                                        </button>
                                    </div>
                                )}

                                {proxyImportMode === 'file' && (
                                    <div className="animate-in fade-in py-8 border-2 border-dashed border-slate-800 rounded-lg flex flex-col items-center justify-center text-slate-500 hover:border-emerald-500/50 hover:bg-slate-900/50 transition-all cursor-pointer relative group">
                                        <FileCode className="w-8 h-8 mb-2 group-hover:text-emerald-500 transition-colors" />
                                        <span className="text-xs">Drop .txt or .csv file</span>
                                        <input 
                                            type="file" 
                                            accept=".txt,.csv"
                                            onChange={handleProxyFileUpload}
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                        />
                                    </div>
                                )}

                                {proxyImportMode === 'api' && (
                                    <div className="animate-in fade-in space-y-3">
                                        <div className="bg-slate-950 p-3 rounded border border-slate-800 text-xs text-slate-400">
                                            <p className="mb-2">Simulate fetching public proxies from external directories.</p>
                                            <div className="flex items-center gap-2 text-emerald-500">
                                                <Cloud className="w-3 h-3" />
                                                <span>Remote Source Ready</span>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={handleFetchPublicProxies}
                                            className="w-full bg-slate-800 hover:bg-slate-700 text-emerald-400 py-2 rounded border border-slate-700 flex items-center justify-center gap-2 text-xs font-bold"
                                        >
                                            <RefreshCw className="w-3 h-3" />
                                            Fetch Public List
                                        </button>
                                        {proxyInputText && (
                                             <button 
                                                onClick={handleImportProxies}
                                                className="w-full bg-emerald-700 hover:bg-emerald-600 py-2 rounded text-white text-xs font-bold transition-colors animate-in slide-in-from-top-1"
                                            >
                                                Import {proxyInputText.split('\n').filter(Boolean).length} Fetched Proxies
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div className="pt-4 border-t border-slate-800">
                                    <button 
                                        onClick={handleCheckProxies} 
                                        disabled={isCheckingProxies}
                                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded border border-slate-700 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                                    >
                                        {isCheckingProxies ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
                                        Test All Proxies
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Global Switch */}
                        <div className={`p-6 rounded-xl border transition-all ${useGlobalProxy ? 'bg-amber-900/10 border-amber-500/50 shadow-lg shadow-amber-900/20' : 'bg-slate-900 border-slate-700'}`}>
                            <div className="flex items-center justify-between mb-2">
                                <h3 className={`font-bold flex items-center gap-2 ${useGlobalProxy ? 'text-amber-500' : 'text-slate-400'}`}>
                                    <Power className="w-5 h-5" />
                                    Global Proxy Mode
                                </h3>
                                <div 
                                    onClick={() => setUseGlobalProxy(!useGlobalProxy)}
                                    className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${useGlobalProxy ? 'bg-amber-500' : 'bg-slate-700'}`}>
                                    <div className={`w-4 h-4 rounded-full bg-white transform transition-transform ${useGlobalProxy ? 'translate-x-6' : 'translate-x-0'}`} />
                                </div>
                            </div>
                            <p className="text-xs text-slate-500">
                                When enabled, all scans and attacks will be routed through the simulated proxy chain. This increases anonymity but adds latency.
                            </p>
                        </div>
                    </div>

                    {/* Proxy List */}
                    <div className="lg:col-span-2">
                         <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-xl flex flex-col h-[600px]">
                            <div className="p-4 bg-slate-900 border-b border-slate-800 flex justify-between items-center">
                                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                    <Network className="w-5 h-5 text-emerald-400" />
                                    Proxy Chain
                                </h2>
                                <span className="text-xs text-slate-500">{proxies.length} Nodes</span>
                            </div>
                            <div className="flex-1 overflow-auto">
                                <table className="w-full text-left text-sm text-slate-400">
                                    <thead className="bg-slate-950 text-slate-500 uppercase text-xs font-medium sticky top-0">
                                        <tr>
                                            <th className="px-4 py-3">Address</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Latency</th>
                                            <th className="px-4 py-3">Anonymity</th>
                                            <th className="px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800">
                                        {proxies.length === 0 ? (
                                            <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-600">No proxies configured. Import some to get started.</td></tr>
                                        ) : (
                                            proxies.map(proxy => (
                                                <tr key={proxy.id} className="hover:bg-slate-800/50">
                                                    <td className="px-4 py-3 font-mono text-white">
                                                        {proxy.ip}:{proxy.port}
                                                        <div className="text-[10px] text-slate-500">{proxy.protocol} • {proxy.country || 'UNK'}</div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {proxy.status === 'active' && <span className="flex items-center gap-1 text-emerald-400 text-xs"><CheckCircle className="w-3 h-3" /> Live</span>}
                                                        {proxy.status === 'dead' && <span className="flex items-center gap-1 text-red-400 text-xs"><XCircle className="w-3 h-3" /> Dead</span>}
                                                        {proxy.status === 'untested' && <span className="flex items-center gap-1 text-slate-500 text-xs"><Activity className="w-3 h-3" /> Untested</span>}
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs">
                                                        {proxy.latency ? (
                                                            <span className={proxy.latency < 300 ? 'text-emerald-400' : 'text-amber-400'}>{proxy.latency}ms</span>
                                                        ) : '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs capitalize">
                                                        {proxy.anonymity || '-'}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <button onClick={() => handleDeleteProxy(proxy.id)} className="text-slate-600 hover:text-red-400 p-1">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                         </div>
                    </div>
                 </div>
              </div>
          )}

          {activeTab === 'settings' && (
              <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* My Profile Card */}
                      <div className="lg:col-span-1 space-y-6">
                          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl relative overflow-hidden">
                              <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-blue-600 to-cyan-500 opacity-20"></div>
                              <div className="relative flex flex-col items-center mb-6 pt-4">
                                 <div className="flex items-center gap-4">

  <div
    className="
      relative
      h-16 w-16
      rounded-full
      overflow-hidden
      border border-cyan-400/30
      bg-black/40
      backdrop-blur-md
      shadow-[0_0_18px_rgba(34,211,238,0.35)]
      flex items-center justify-center
      transition-all duration-300
      hover:scale-105
    "
  >
    <img
      src="logos/netsentry.png"
      alt="NetSentry"
      className="
        h-full w-full
        object-cover
      "
    />
  </div>
</div>
                                  <h2 className="text-xl font-bold text-white">{currentUser?.fullName}</h2>
                                  <span className="bg-cyan-900/30 text-cyan-400 px-3 py-1 rounded-full text-xs font-mono border border-cyan-900/50 mt-2 uppercase">{currentUser?.role}</span>
                              </div>
                              <div className="space-y-4 border-t border-slate-800 pt-6">
                                  <div className="flex items-center justify-between text-sm">
                                      <span className="text-slate-500 flex items-center gap-2"><User className="w-4 h-4"/> Username</span>
                                      <span className="text-slate-300 font-mono">{currentUser?.username}</span>
                                  </div>
                                  <div className="flex items-center justify-between text-sm">
                                      <span className="text-slate-500 flex items-center gap-2"><Info className="w-4 h-4"/> Email</span>
                                      <span className="text-slate-300">{currentUser?.email}</span>
                                  </div>
                                  <div className="flex items-center justify-between text-sm">
                                      <span className="text-slate-500 flex items-center gap-2"><Clock className="w-4 h-4"/> Last Login</span>
                                      <span className="text-slate-300">{currentUser?.lastLogin ? new Date(currentUser.lastLogin).toLocaleDateString() + ' ' + new Date(currentUser.lastLogin).toLocaleTimeString() : 'Never'}</span>
                                  </div>
                              </div>
                          </div>

                           {/* Change Password Card */}
                           <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl">
                               <div className="flex justify-between items-center mb-4">
                                   <h3 className="text-sm font-bold text-slate-400 uppercase flex items-center gap-2">
                                       <Lock className="w-4 h-4" /> Password Management
                                   </h3>
                                   <button 
                                      onClick={() => setIsChangePassOpen(!isChangePassOpen)}
                                      className="text-xs text-blue-400 hover:underline"
                                   >
                                       {isChangePassOpen ? 'Cancel' : 'Change Password'}
                                   </button>
                               </div>

                               {isChangePassOpen ? (
                                   <form onSubmit={handleChangePassword} className="space-y-3 animate-in fade-in slide-in-from-top-1">
                                       <input 
                                          type="password"
                                          placeholder="Current Password"
                                          className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"
                                          value={changePassForm.current}
                                          onChange={e => setChangePassForm({...changePassForm, current: e.target.value})}
                                       />
                                       <input 
                                          type="password"
                                          placeholder="New Password"
                                          className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"
                                          value={changePassForm.new}
                                          onChange={e => setChangePassForm({...changePassForm, new: e.target.value})}
                                       />
                                       <input 
                                          type="password"
                                          placeholder="Confirm New Password"
                                          className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"
                                          value={changePassForm.confirm}
                                          onChange={e => setChangePassForm({...changePassForm, confirm: e.target.value})}
                                       />
                                       {passMessage.text && (
                                           <div className={`text-xs p-2 rounded ${passMessage.type === 'error' ? 'bg-red-900/20 text-red-400' : 'bg-green-900/20 text-green-400'}`}>
                                               {passMessage.text}
                                           </div>
                                       )}
                                       <button 
                                          type="submit"
                                          className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded text-sm font-semibold transition-colors shadow-lg shadow-blue-900/20"
                                       >
                                           Update Credentials
                                       </button>
                                   </form>
                               ) : (
                                   <div className="space-y-3">
                                       <div className="flex items-center gap-3 p-3 bg-slate-950/50 rounded-lg border border-slate-800">
                                           <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                           <div className="flex-1">
                                               <div className="text-xs font-bold text-white">Password Status</div>
                                               <div className="text-[10px] text-slate-500">Secure (Last updated recently)</div>
                                           </div>
                                           <CheckCircle className="w-4 h-4 text-emerald-500" />
                                       </div>
                                   </div>
                               )}
                           </div>
                      </div>

                      <div className="lg:col-span-2 space-y-6">
                          {/* User Management */}
                          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-xl flex flex-col">
                              <div className="flex justify-between items-center mb-6">
                                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                                      <Users className="w-5 h-5 text-purple-400" />
                                      Control Users
                                  </h2>
                                  {currentUser?.role === 'admin' && (
                                      <button 
                                          onClick={() => {
                                              setIsAddingUser(!isAddingUser);
                                              if(!isAddingUser) {
                                                  // Resetting form for add
                                                  setNewUser({ role: 'analyst' });
                                                  setEditingUserId(null);
                                              }
                                          }}
                                          className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${isAddingUser ? 'bg-slate-800 text-slate-400' : 'bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-900/20'}`}
                                      >
                                          {isAddingUser ? <X className="w-4 h-4"/> : <UserPlus className="w-4 h-4"/>}
                                          {isAddingUser ? 'Cancel' : 'Add User'}
                                      </button>
                                  )}
                              </div>

                              {isAddingUser && (
                                  <div className="mb-6 bg-slate-950 border border-purple-900/30 p-4 rounded-xl animate-in slide-in-from-top-2">
                                      <h3 className="text-xs font-bold text-purple-400 uppercase mb-4">
                                          {editingUserId ? 'Edit User Details' : 'New User Details'}
                                      </h3>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                          <div>
                                              <label className="text-xs text-slate-500 mb-1 block">Full Name</label>
                                              <input 
                                                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white focus:border-purple-500 outline-none"
                                                  value={newUser.fullName || ''}
                                                  onChange={e => setNewUser({...newUser, fullName: e.target.value})}
                                              />
                                          </div>
                                          <div>
                                              <label className="text-xs text-slate-500 mb-1 block">Email Address</label>
                                              <input 
                                                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white focus:border-purple-500 outline-none"
                                                  value={newUser.email || ''}
                                                  onChange={e => setNewUser({...newUser, email: e.target.value})}
                                              />
                                          </div>
                                          <div>
                                              <label className="text-xs text-slate-500 mb-1 block">Username</label>
                                              <input 
                                                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white focus:border-purple-500 outline-none"
                                                  value={newUser.username || ''}
                                                  onChange={e => setNewUser({...newUser, username: e.target.value})}
                                              />
                                          </div>
                                          <div>
                                              <label className="text-xs text-slate-500 mb-1 block">
                                                  {editingUserId ? 'Reset Password (Optional)' : 'Temporary Password'}
                                              </label>
                                              <input 
                                                  type="password"
                                                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white focus:border-purple-500 outline-none"
                                                  value={newUser.password || ''}
                                                  onChange={e => setNewUser({...newUser, password: e.target.value})}
                                                  placeholder={editingUserId ? "Leave empty to keep current" : ""}
                                              />
                                          </div>
                                      </div>
                                      <div className="flex justify-between items-center">
                                          <div className="flex gap-4">
                                              <label className="flex items-center gap-2 cursor-pointer">
                                                  <input type="radio" name="role" checked={newUser.role === 'admin'} onChange={() => setNewUser({...newUser, role: 'admin'})} />
                                                  <span className="text-sm text-slate-300">Admin</span>
                                              </label>
                                              <label className="flex items-center gap-2 cursor-pointer">
                                                  <input type="radio" name="role" checked={newUser.role === 'analyst'} onChange={() => setNewUser({...newUser, role: 'analyst'})} />
                                                  <span className="text-sm text-slate-300">Analyst</span>
                                              </label>
                                              <label className="flex items-center gap-2 cursor-pointer">
                                                  <input type="radio" name="role" checked={newUser.role === 'viewer'} onChange={() => setNewUser({...newUser, role: 'viewer'})} />
                                                  <span className="text-sm text-slate-300">Viewer</span>
                                              </label>
                                          </div>
                                          <button 
                                              onClick={handleSaveUser}
                                              className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-purple-900/20"
                                          >
                                              {editingUserId ? 'Update Account' : 'Create Account'}
                                          </button>
                                      </div>
                                  </div>
                              )}

                              <div className="flex-1 overflow-auto max-h-[400px]">
                                  <table className="w-full text-left">
                                      <thead className="text-xs text-slate-500 uppercase bg-slate-950/50 sticky top-0">
                                          <tr>
                                              <th className="px-4 py-3">User</th>
                                              <th className="px-4 py-3">Role</th>
                                              <th className="px-4 py-3">Created</th>
                                              <th className="px-4 py-3 text-right">Action</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-800">
                                          {systemUsers.map(user => (
                                              <tr key={user.id} className="hover:bg-slate-800/50 group">
                                                  <td className="px-4 py-3">
                                                      <div className="flex items-center gap-3">
                                                          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-700">
                                                              {user.username.substring(0,2).toUpperCase()}
                                                          </div>
                                                          <div>
                                                              <div className="text-sm font-medium text-white">{user.fullName}</div>
                                                              <div className="text-xs text-slate-500">{user.email}</div>
                                                          </div>
                                                      </div>
                                                  </td>
                                                  <td className="px-4 py-3">
                                                      <span className={`text-xs px-2 py-1 rounded border capitalize ${
                                                          user.role === 'admin' ? 'bg-rose-900/20 text-rose-400 border-rose-900/30' :
                                                          user.role === 'analyst' ? 'bg-blue-900/20 text-blue-400 border-blue-900/30' :
                                                          'bg-slate-800 text-slate-400 border-slate-700'
                                                      }`}>
                                                          {user.role}
                                                      </span>
                                                  </td>
                                                  <td className="px-4 py-3 text-xs text-slate-500 font-mono">
                                                      {new Date(user.createdAt).toLocaleDateString()}
                                                  </td>
                                                  <td className="px-4 py-3 text-right">
                                                      {currentUser?.role === 'admin' && user.id !== currentUser.id && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button 
                                                                onClick={() => handleEditUser(user)}
                                                                className="text-slate-600 hover:text-cyan-400 transition-colors p-1"
                                                                title="Edit User"
                                                            >
                                                                <Edit className="w-4 h-4" />
                                                            </button>
                                                            <button 
                                                                onClick={() => handleDeleteUser(user.id)}
                                                                className="text-slate-600 hover:text-red-400 transition-colors p-1"
                                                                title="Delete User"
                                                            >
                                                                <UserMinus className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                      )}
                                                      {user.id === currentUser?.id && (
                                                          <span className="text-xs text-slate-600 italic">You</span>
                                                      )}
                                                  </td>
                                              </tr>
                                          ))}
                                      </tbody>
                                  </table>
                              </div>
                          </div>

                          {/* Email Notification Settings */}
                           <div className="max-w-4xl mx-auto space-y-6">
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 shadow-xl">
                      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><Mail className="w-6 h-6 text-yellow-500" /> Notification Engine</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <input className="bg-slate-950 border border-slate-800 p-3 rounded" placeholder="SMTP Host" value={smtpConfig.host} onChange={e => setSmtpConfig({...smtpConfig, host: e.target.value})} />
                          <input className="bg-slate-950 border border-slate-800 p-3 rounded" placeholder="Port" type="number" value={smtpConfig.port} onChange={e => setSmtpConfig({...smtpConfig, port: parseInt(e.target.value)})} />
                          <input className="bg-slate-950 border border-slate-800 p-3 rounded" placeholder="Username" value={smtpConfig.user} onChange={e => setSmtpConfig({...smtpConfig, user: e.target.value})} />
                          <input className="bg-slate-950 border border-slate-800 p-3 rounded" placeholder="Password" type="password" value={smtpConfig.pass} onChange={e => setSmtpConfig({...smtpConfig, pass: e.target.value})} />
                          <input className="bg-slate-950 border border-slate-800 p-3 rounded" placeholder="Alert Recipient" value={smtpConfig.toEmail} onChange={e => setSmtpConfig({...smtpConfig, toEmail: e.target.value})} />
                      </div>
                      <div className="flex items-center gap-4 mt-6">
                          <label className="flex items-center gap-2 cursor-pointer">
                              <input type="checkbox" checked={smtpConfig.enabled} onChange={e => setSmtpConfig({...smtpConfig, enabled: e.target.checked})} />
                              <span className="text-sm font-bold text-slate-300">Auto-Email Results</span>
                          </label>
                          <button 
                              onClick={handleSaveSmtp}
                              disabled={isSavingSmtp}
                              className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-sm font-bold transition-colors flex items-center gap-2"
                          >
                              {isSavingSmtp ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
                              Save Engine Config
                          </button>
                                                                    <button 
                                              onClick={handleTestSmtp}
                                              disabled={isTestingSmtp}
                                              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                                          >
                                              {isTestingSmtp ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Send className="w-4 h-4"/>}
                                              Test Connection
                                          </button>
                      </div>
                  </div>
              </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'about' && (
              <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="text-center space-y-4 py-8">
                      <div className="inline-block p-4 rounded-full bg-slate-900 border border-slate-800 shadow-2xl">
<div
  className="
    flex items-center justify-center
    w-16 h-16 md:w-20 md:h-20
    rounded-2xl
    bg-black/40
    border border-green-500/20
    backdrop-blur-md
    shadow-[0_0_25px_rgba(0,255,120,0.15)]
  "
>
  <img
    src="logos/netsentry.png"
    alt="NetSentry Logo"
    className="
      w-12 h-12 md:w-14 md:h-14
      object-contain
      drop-shadow-[0_0_10px_rgba(0,255,120,0.5)]
      hover:scale-105
      transition-all duration-300
    "
  />
</div>
</div>

                      <h1 className="text-4xl font-bold text-white tracking-tight">NetSentry SecOps <span className="text-cyan-400">v3.1</span></h1>
                      <p className="text-slate-400 max-w-lg mx-auto">
                          Advanced Security Operations Dashboard for Network Reconnaissance, Vulnerability Assessment, and Infrastructure Auditing.
                      </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                              <BookOpen className="w-5 h-5 text-purple-400" /> Documentation
                          </h3>
                          <div className="space-y-4">
                              <details className="group">
                                  <summary className="flex justify-between items-center font-medium cursor-pointer list-none text-slate-300 hover:text-white">
                                      <span>Local Agent Mode (Real Scanning)</span>
                                      <span className="transition group-open:rotate-180"><ChevronDown className="w-4 h-4"/></span>
                                  </summary>
                                  <div className="text-slate-400 text-sm mt-3 group-open:animate-in group-open:slide-in-from-top-1 leading-relaxed">
                                      To perform real scans, you must run the backend agent locally.
                                      <code className="block bg-black p-2 rounded mt-2 text-xs font-mono">
                                          npm install<br/>
                                          node server.js
                                      </code>
                                      Then toggle "REAL AGENT" in the sidebar. This enables SQLite database persistence.
                                  </div>
                              </details>
                              <div className="border-t border-slate-800"></div>
                              <details className="group">
                                  <summary className="flex justify-between items-center font-medium cursor-pointer list-none text-slate-300 hover:text-white">
                                      <span>Brute Force Simulation</span>
                                      <span className="transition group-open:rotate-180"><ChevronDown className="w-4 h-4"/></span>
                                  </summary>
                                  <div className="text-slate-400 text-sm mt-3 group-open:animate-in group-open:slide-in-from-top-1 leading-relaxed">
                                      Go to <strong>Penetration Test</strong>. Load a target. Configure username/password lists using the Dictionary Manager. Adjust delay/jitter for evasion. Toggle "IDS Detection" to stop if the server blocks connections.
                                  </div>
                              </details>
                          </div>
                      </div>

                      <div className="space-y-6">
                          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                  <Info className="w-5 h-5 text-blue-400" /> System Info
                              </h3>
                              <div className="space-y-3 text-sm">
                                  <div className="flex justify-between">
                                      <span className="text-slate-500">Build Version</span>
                                      <span className="text-slate-300 font-mono">3.1.0-stable</span>
                                  </div>
                                  <div className="flex justify-between">
                                      <span className="text-slate-500">React Runtime</span>
                                      <span className="text-slate-300 font-mono">v18.2.0</span>
                                  </div>
                                  <div className="flex justify-between">
                                      <span className="text-slate-500">Agent Status</span>
                                      <span className={`font-mono font-bold ${agentOnline ? 'text-emerald-400' : 'text-slate-500'}`}>
                                          {agentOnline ? 'ONLINE (SQLite)' : 'DISCONNECTED'}
                                      </span>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          )}
        </div>
      </main>
    </div>
  );
}
function setIsSavingSmtp(arg0: boolean) {
    throw new Error('Function not implemented.');
}

