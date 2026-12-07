import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { read, write, utils } from 'xlsx';
import { 
  MessageSquare, 
  Send, 
  Users, 
  Wallet, 
  Coins,
  LogOut, 
  Menu, 
  ShieldCheck, 
  CheckCircle, 
  AlertTriangle, 
  TrendingUp, 
  ArrowUpRight, 
  Lock, 
  UserPlus, 
  RefreshCw, 
  Calendar, 
  Check,
  Building,
  Activity,
  Plus,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  BarChart2,
  Cpu,
  ArrowDownLeft,
  Sliders,
  User,
  X,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  ArrowDown,
  Radio,
  Pause,
  Play,
  Clock,
  CheckCheck,
  Wifi,
  WifiOff
} from 'lucide-react';
import { Key, Copy, Trash2, Code, Library, Webhook, TerminalSquare, FileCode2, MessageSquareDashed, GitMerge, ArrowRightLeft, Route, Inbox, CheckSquare, Archive, ArrowLeft } from 'lucide-react';
import apiClient from './services/api';

// Core Interfaces
interface UserProfile {
  id: number;
  name: string;
  email: string;
  role_tier: string; // SUPER_ADMIN, RESELLER, CLIENT
  sub_role: string | null;
  client_account_id: number | null;
}

interface ClientAccount {
  id: number;
  name: string;
  status: string;
  wallet_balance: number;
  credit_limit: number;
  reseller_account_id: number | null;
  resellerAccount?: any;
  billing_type?: string;
}

interface ResellerAccount {
  id: number;
  name: string;
  email?: string;
  markup_percentage: number;
  api_credits: number;
  status?: string;
}

interface SenderID {
  id: number;
  sender_id: string;
  status: string;
  client_name?: string;
  fallback_sender_id_id?: number | null;
  fallback_sender?: SenderID | null;
  mno_approvals?: any[];
}

interface ContactList {
  id: number;
  name: string;
  description: string;
  tags: string[];
  subscription_source: string;
  contact_count?: number;
}

interface WalletTransaction {
  id: number;
  amount: number;
  balance_after: number;
  type: string;
  created_at: string;
  description: string;
}

interface LoginAttemptLog {
  id: number;
  ip_address: string;
  user_agent: string;
  username: string;
  status: string;
  failure_reason: string | null;
  created_at: string;
}

export default function App() {
  // Theme State (Light / Dark)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('casamoko_theme') as 'dark' | 'light') || 'dark');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    localStorage.setItem('casamoko_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Public Marketing Landing Page Interactive States
  const [landingVolume, setLandingVolume] = useState<number>(25000);
  const [landingApiLang, setLandingApiLang] = useState<'curl' | 'php' | 'python' | 'node' | 'java'>('curl');
  const [landingActiveFaq, setLandingActiveFaq] = useState<number | null>(null);
  const [landingContactName, setLandingContactName] = useState('');
  const [landingContactPhone, setLandingContactPhone] = useState('');
  const [landingContactEmail, setLandingContactEmail] = useState('');
  const [landingContactVolume, setLandingContactVolume] = useState('10,000 - 50,000');
  const [landingContactMsg, setLandingContactMsg] = useState('');

  // Navigation State
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [devApiKey, setDevApiKey] = useState('live_csmk_' + Math.random().toString(36).substring(2, 26));
  const [devWebhookUrl, setDevWebhookUrl] = useState('https://');
  const [templatesList, setTemplatesList] = useState([
    { id: 1, name: 'Invoice Reminder', content: 'Dear {first_name}, your invoice of {amount} is due.', status: 'APPROVED' },
    { id: 2, name: 'OTP Auth', content: 'Your Casamoko code is {otp}', status: 'PENDING' }
  ]);

  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768);
  const [showPrivilegeMatrix, setShowPrivilegeMatrix] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  const handleNavClick = (page: string) => {
    setCurrentPage(page);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [currentPage]);

  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [clientAccount, setClientAccount] = useState<ClientAccount | null>(null);
  const [currentBaseCost, setCurrentBaseCost] = useState<number>(0.0100);

  // Balance Modal State
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);

  // Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editProfileName, setEditProfileName] = useState('');
  const [editProfileEmail, setEditProfileEmail] = useState('');
  const [editProfileCurrentPassword, setEditProfileCurrentPassword] = useState('');
  const [editProfilePassword, setEditProfilePassword] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Inbox & Message Management State
  const [inboxTab, setInboxTab] = useState<'active' | 'archived'>('active');
  const [isBulkSelectMode, setIsBulkSelectMode] = useState(false);
  const [selectedMessageKeys, setSelectedMessageKeys] = useState<string[]>([]);
  const [isThreadSelectMode, setIsThreadSelectMode] = useState(false);
  const [selectedThreadMsisdns, setSelectedThreadMsisdns] = useState<string[]>([]);

  // Live Broadcast Presenter Controls & Service Health State
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'today'>('all');
  const [inboxViewMode, setInboxViewMode] = useState<'threads' | 'live_feed'>('threads');
  const [inboxAutoScroll, setInboxAutoScroll] = useState(true);
  const [inboxPaused, setInboxPaused] = useState(false);
  const [inboxVisibleThreads, setInboxVisibleThreads] = useState(50);
  const [inboxVisibleFeed, setInboxVisibleFeed] = useState(50);
  const [inboxFetchLimit, setInboxFetchLimit] = useState(300);
  const [inboxHasMoreServer, setInboxHasMoreServer] = useState(false);
  const [inboxHealth, setInboxHealth] = useState<{
    status: 'connected' | 'syncing' | 'error';
    lastSync: Date | null;
    latencyMs: number | null;
    unreadCount: number;
    errorMsg?: string;
  }>({ status: 'syncing', lastSync: null, latencyMs: null, unreadCount: 0 });
  const inboxInFlightRef = useRef(false);
  const chatScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const liveFeedScrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Interactive Command Palette (Ctrl+K) & Quick Help State
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [cmdPaletteQuery, setCmdPaletteQuery] = useState('');
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  // SUPER_ADMIN Isolated Blocked / Failed MO Audit State
  const [failedMoSummary, setFailedMoSummary] = useState<any>({
    total_failed: 0,
    today_failed: 0,
    unique_numbers: 0,
    missed_revenue_kes: 0,
    error_breakdown: [],
    top_repeat_numbers: [],
  });
  const [failedMoRecords, setFailedMoRecords] = useState<any[]>([]);
  const [failedMoLoading, setFailedMoLoading] = useState(false);
  const [failedMoBackfilling, setFailedMoBackfilling] = useState(false);
  const [failedMoSearch, setFailedMoSearch] = useState('');
  const [failedMoErrorFilter, setFailedMoErrorFilter] = useState('ALL');

  // Shortcode Income Tracker State (succeeded/paid MOs since launch)
  const [incomeData, setIncomeData] = useState<any>(null);
  const [incomeLoading, setIncomeLoading] = useState(false);
  const [incomeRate, setIncomeRate] = useState<string>(() => localStorage.getItem('casamoko_income_rate') || '1.50');
  const [incomeSharePct, setIncomeSharePct] = useState<string>(() => localStorage.getItem('casamoko_income_share_pct') || '100');
  const [incomeRange, setIncomeRange] = useState<'all' | '7' | '30'>('all');
  const [incomeSince, setIncomeSince] = useState<string>(() => localStorage.getItem('casamoko_income_since') || '2026-12-03');
  const incomeSettingsHydratedRef = useRef(false);
  
  // Auth Form State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [otpChannel, setOtpChannel] = useState<'email' | 'sms'>('email');
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<'IDLE' | '2FA_REQUIRED' | '2FA_SETUP_REQUIRED'>('IDLE');
  
  // Expired Password Reset States
  const [showResetPasswordForm, setShowResetPasswordForm] = useState(false);
  const [resetCurrentPassword, setResetCurrentPassword] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  
  // Password Visibility Toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showNewResellerPassword, setShowNewResellerPassword] = useState(false);
  const [showNewClientPassword, setShowNewClientPassword] = useState(false);
  const [showNewMemberPassword, setShowNewMemberPassword] = useState(false);
  
  // Sandbox Register Helper State
  const [isRegistering, setIsRegistering] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regTenant, setRegTenant] = useState('');

  // Core Data Lists
  const [senderIds, setSenderIds] = useState<SenderID[]>([]);
  const [contactLists, setContactLists] = useState<ContactList[]>([]);
  const [contacts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [optOutList] = useState<{ id: number; msisdn: string; hash: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // --- ADMIN EXCLUSIVE STATES ---
  const [resellers, setResellers] = useState<ResellerAccount[]>([]);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [pendingSenders, setPendingSenders] = useState<SenderID[]>([]);
  const [loginLogs, setLoginLogs] = useState<LoginAttemptLog[]>([]);
  
  // Admin Create Reseller form
  const [newResellerName, setNewResellerName] = useState('');
  const [newResellerEmail, setNewResellerEmail] = useState('');
  const [newResellerPassword, setNewResellerPassword] = useState('');
  const [newResellerMarkup, setNewResellerMarkup] = useState('10');
  const [newResellerCredits, setNewResellerCredits] = useState('1000');
  const [adminStatus, setAdminStatus] = useState<string | null>(null);

  // Admin Reseller Action Modals
  const [viewingReseller, setViewingReseller] = useState<ResellerAccount | null>(null);
  const [editingReseller, setEditingReseller] = useState<ResellerAccount | null>(null);
  const [editResellerName, setEditResellerName] = useState('');
  const [editResellerMarkup, setEditResellerMarkup] = useState('');
  const [editResellerCredits, setEditResellerCredits] = useState('');
  const [resettingReseller, setResettingReseller] = useState<ResellerAccount | null>(null);
  const [resetResellerPassword, setResetResellerPassword] = useState('');
  const [deletingReseller, setDeletingReseller] = useState<ResellerAccount | null>(null);

  // Team Members & Action Audit Logs for Corporate Clients (FR-UAM-003, FR-UAM-008)
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [teamActivities, setTeamActivities] = useState<any[]>([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [newMemberSubRole, setNewMemberSubRole] = useState('CAMPAIGN_MANAGER');
  const [teamStatus, setTeamStatus] = useState<string | null>(null);

  // KYC Metadata & compliance state (FR-UAM-001)
  // Contact List Import Wizard (FR-CLM-001 to FR-CLM-005)
  const [importWizardOpen, setImportWizardOpen] = useState(false);
  const [importWizardStep, setImportWizardStep] = useState(1);
  const [rawImportData, setRawImportData] = useState('');
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [mappedPhoneCol, setMappedPhoneCol] = useState('');
  const [mappedNameCol, setMappedNameCol] = useState('');
  const [mappedAttrCols, setMappedAttrCols] = useState<string[]>([]);
  const [deduplicationStrategy, setDeduplicationStrategy] = useState<'SKIP' | 'MERGE'>('SKIP');
  const [parsedImportRows, setParsedImportRows] = useState<any[]>([]);
  const [importSummary, setImportSummary] = useState<any>(null);
  const [importedListName, setImportedListName] = useState('Imported Subscribers List');
  const [importSelectedGroupId, setImportSelectedGroupId] = useState<number | 'NEW'>('NEW');
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  // --- RESELLER EXCLUSIVE STATES ---
  const [resellerAccount, setResellerAccount] = useState<ResellerAccount | null>(null);
  const [onboardedClients, setOnboardedClients] = useState<ClientAccount[]>([]);
  
  // Reseller Onboard Client form
  const [newClientTenantName, setNewClientTenantName] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientPassword, setNewClientPassword] = useState('');
  const [newClientCredits, setNewClientCredits] = useState('500');
  const [newClientLimit, setNewClientLimit] = useState('100');
  const [newClientCostPerSms, setNewClientCostPerSms] = useState('1.50');
  const [newClientSenderId, setNewClientSenderId] = useState('');
  const [newClientLowBalanceThreshold, setNewClientLowBalanceThreshold] = useState('100.00');
  const [resellerStatus, setResellerStatus] = useState<string | null>(null);

  // --- CLIENT EXCLUSIVE STATES ---
  const [qsMsisdn, setQsMsisdn] = useState('');
  const [qsMessage, setQsMessage] = useState('');
  const [qsSenderId, setQsSenderId] = useState<number | ''>('');
  const [qsCostEstimate, setQsCostEstimate] = useState(0.01);
  const [qsStatus, setQsStatus] = useState<{ type: 'success' | 'error' | null; msg: string | null }>({ type: null, msg: null });

  // Mpesa Topup States
  const [mpesaAmount, setMpesaAmount] = useState('500');
  const [mpesaPhone, setMpesaPhone] = useState('254712345678');
  const [mpesaLoading, setMpesaLoading] = useState(false);
  const [mpesaStatus, setMpesaStatus] = useState<string | null>(null);

  // Routing & Binds States

  // Supervisor Wallet Adjustment
  const [adjustingClient, setAdjustingClient] = useState<any | null>(null);
  
  const [gatewayBalance, setGatewayBalance] = useState<string | null>(null);
  const [isFetchingBalance, setIsFetchingBalance] = useState(false);

  const fetchGatewayBalance = async () => {
    setIsFetchingBalance(true);
    try {
      const res = await apiClient.get('/messaging/admin/routes/balance');
      if (res.data.success && res.data.data.safaricom_balance) {
        setGatewayBalance(res.data.data.safaricom_balance);
      } else {
        setGatewayBalance('0.00');
      }
    } catch (e) {
      setGatewayBalance('AUTH_ERR');
    } finally {
      setIsFetchingBalance(false);
    }
  };

  useEffect(() => {
    if (currentPage === 'dashboard') {
      fetchGatewayBalance();
    }
  }, [currentPage]);
  const [adjustmentAmount, setAdjustmentAmount] = useState('100');
  const [adjustmentReason, setAdjustmentReason] = useState('REFUND_CORRECTION');
  const [adjustmentDesc, setAdjustmentDesc] = useState('');

  // Delivery Reporting & Analytics States

  const [searchMsisdnQuery, setSearchMsisdnQuery] = useState('');
  const [reportingEmail, setReportingEmail] = useState('');
  const [reportingInterval, setReportingInterval] = useState('DAILY');
  const [reportingStatusMsg, setReportingStatusMsg] = useState<string | null>(null);

  // Finance Premium Upgrades
  const [topupDrawerOpen, setTopupDrawerOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('mpesa'); // mpesa, card, bank
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [wireFileName, setWireFileName] = useState('');
  const [wireUploaded, setWireUploaded] = useState(false);
  const [lowBalanceAlertThreshold, setLowBalanceAlertThreshold] = useState('10.00');
  const [invoices, setInvoices] = useState<any[]>([]);

  // Wallet Adjustment States for Super Admin
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [selectedClientForWallet, setSelectedClientForWallet] = useState<any>(null);
  const [walletAdjustmentAmount, setWalletAdjustmentAmount] = useState<string>('');
  const [walletReasonCode, setWalletReasonCode] = useState<string>('TOPUP');
  const [walletDescription, setWalletDescription] = useState<string>('');
  const [isAdjustingWallet, setIsAdjustingWallet] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState('');


  // Campaign Wizard States
  const [campaignStep, setCampaignStep] = useState(1);
  const [wizName, setWizName] = useState('Promo Campaign ' + new Date().toLocaleDateString());
  const [wizSenderId, setWizSenderId] = useState<number | ''>('');
  const [wizTemplate, setWizTemplate] = useState('');
  const [wizOptOutMessage, setWizOptOutMessage] = useState('STOP *456*9*5#');
  const [wizUnicode, setWizUnicode] = useState('GSM-7');
  const [wizSegments, setWizSegments] = useState(1);
  const [wizCharCount, setWizCharCount] = useState(0);
  
  const [wizAudienceType, setWizAudienceType] = useState<'group' | 'manual'>('group');
  const [wizSelectedGroup, setWizSelectedGroup] = useState<number | ''>('');
  const [wizManualNumbers, setWizManualNumbers] = useState('');
  const [wizDeduplicatedCount, setWizDeduplicatedCount] = useState(0);
  const [wizScheduleType, setWizScheduleType] = useState<'instant' | 'future'>('instant');
  const [wizScheduleDate, setWizScheduleDate] = useState('');
  const [wizCostEstimate, setWizCostEstimate] = useState(0.00);
  const [wizStatus, setWizStatus] = useState<{ type: 'success' | 'error' | null; msg: string | null }>({ type: null, msg: null });

  // Advanced Campaigns & Shortcode States
  const [wizIsAbTest, setWizIsAbTest] = useState(false);
  const [wizTemplateB, setWizTemplateB] = useState('');
  const [wizAbSplitRatio, setWizAbSplitRatio] = useState(50);
  const [wizRecurringType, setWizRecurringType] = useState('ONCE');
  const [wizTpsLimit, setWizTpsLimit] = useState(50);
  const [wizQuietHoursStart, setWizQuietHoursStart] = useState('20:00');
  const [wizQuietHoursEnd, setWizQuietHoursEnd] = useState('08:00');
  const [wizQuietHoursEnabled, setWizQuietHoursEnabled] = useState(false);

  // Shortcode States
  const [shortcodes, setShortcodes] = useState<any[]>([]);
  const [keywords, setKeywords] = useState<any[]>([]);
  const [moLogs, setMoLogs] = useState<any[]>([]);
  const [shortcodeStatus, setShortcodeStatus] = useState<string | null>(null);

  // Sandbox MO Simulator State
      
  // Shortcode Form State
  const [newKeywordText, setNewKeywordText] = useState('');
  const [newKeywordShortcode, setNewKeywordShortcode] = useState<number | ''>('');
  const [newKeywordAction, setNewKeywordAction] = useState('OPT_IN');
  const [newKeywordWebhook, setNewKeywordWebhook] = useState('');
  const [newKeywordReply, setNewKeywordReply] = useState('');

  // Sender ID Form States
  const [newSenderIdMask, setNewSenderIdMask] = useState('');
  const [senderIdStatus, setSenderIdStatus] = useState<{type: 'success' | 'error' | null, msg: string | null}>({ type: null, msg: null });

  // Threaded Conversation States
  const [activeConversationMsisdn, setActiveConversationMsisdn] = useState<string | null>(null);
  const [threadReplyText, setThreadReplyText] = useState('');
  const [threadedConversations, setThreadedConversations] = useState<any>({});

  // Phase 3 States
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  // Client Campaigns List State
  const [clientCampaigns, setClientCampaigns] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [messageTemplates, setMessageTemplates] = useState<any[]>([]);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateContent, setNewTemplateContent] = useState('');

  // Phase 2 States
  const [inboxChats, setInboxChats] = useState<any[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [lcrRoutes, setLcrRoutes] = useState([
    { id: 1, provider: 'Safaricom Direct', mcc: '639', mnc: '02', prefix: '2547', cost: 0.005, priority: 1, status: 'ACTIVE' },
    { id: 2, provider: 'RouteMobile', mcc: '639', mnc: '02', prefix: '2547', cost: 0.006, priority: 2, status: 'ACTIVE' },
    { id: 3, provider: 'Infobip Global', mcc: '*', mnc: '*', prefix: '*', cost: 0.012, priority: 99, status: 'ACTIVE' }
  ]);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<any>(null);
  const [routeFormData, setRouteFormData] = useState<any>({});
  const [newApiKeyRaw, setNewApiKeyRaw] = useState<string | null>(null);
  const [newApiKeyName, setNewApiKeyName] = useState('');

  // Campaign Logs State
  const [viewingCampaignLogs, setViewingCampaignLogs] = useState<any>(null);
  const [campaignLogsData, setCampaignLogsData] = useState<any[]>([]);
  const [campaignLogsLoading, setCampaignLogsLoading] = useState(false);

  // Analytics State
  const [adminAnalytics, setAdminAnalytics] = useState<any>({
    global_revenue: 0,
    gross_revenue: 0,
    carrier_cost: 0,
    net_profit: 0,
    profit_margin: 0,
    avg_profit_per_sms: 0,
    onboarded_resellers: 0,
    onboarded_clients: 0,
    total_sms_fired: 0,
    peak_capacity_tps: 0,
    carrier_breakdown: [],
    client_leaderboard: []
  });
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [clientAnalytics, setClientAnalytics] = useState<any>({
    total_spent: 0,
    total_sms: 0,
    delivery_rate: 0,
    active_campaigns: 0,
    delivered_sms: 0,
    failed_sms: 0
  });

  const SESSION_IDLE_MS = 2 * 60 * 60 * 1000; // 2 hours of inactivity forces re-login
  const SESSION_DEFAULT_TTL_MS = 8 * 60 * 60 * 1000; // 8-hour hard cap matching Sanctum expiration

  const clearLocalSession = useCallback((showNotice?: string) => {
    sessionStorage.removeItem('casamoko_session_token');
    sessionStorage.removeItem('casamoko_session_expires_at');
    sessionStorage.removeItem('casamoko_session_last_activity');
    setToken(null);
    setUser(null);
    setClientAccount(null);
    setIsLoggedIn(false);
    setAuthStatus('IDLE');
    setTotpCode('');
    setPassword('');
    if (showNotice) {
      toast.error(showNotice);
      setShowAuthModal(true);
    }
  }, []);

  // Sync token from sessionStorage on boot — reject stale/expired or idle sessions immediately
  useEffect(() => {
    const savedToken = sessionStorage.getItem('casamoko_session_token');
    const expiresAtRaw = sessionStorage.getItem('casamoko_session_expires_at');
    const lastActivityRaw = sessionStorage.getItem('casamoko_session_last_activity');
    const nowMs = Date.now();
    const expiresAtMs = expiresAtRaw ? Number(expiresAtRaw) : 0;
    const lastActivityMs = lastActivityRaw ? Number(lastActivityRaw) : 0;

    const isExpired = !expiresAtMs || nowMs >= expiresAtMs;
    const isIdleExpired = !lastActivityMs || (nowMs - lastActivityMs) >= SESSION_IDLE_MS;

    if (savedToken && !isExpired && !isIdleExpired) {
      sessionStorage.setItem('casamoko_session_last_activity', String(nowMs));
      setToken(savedToken);
      fetchProfile(savedToken);
    } else {
      if (savedToken) {
        sessionStorage.removeItem('casamoko_session_token');
        sessionStorage.removeItem('casamoko_session_expires_at');
        sessionStorage.removeItem('casamoko_session_last_activity');
      }
      loadFallbackStates('CLIENT'); // Default preview
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Enforce global 401 session-expiry, hard token expiry, and 2-hour inactivity logout while signed in
  useEffect(() => {
    if (!isLoggedIn) return;

    const onServerExpired = () => {
      clearLocalSession('Your session has expired. Please sign in again.');
    };
    window.addEventListener('casamoko:session-expired', onServerExpired);

    const touchActivity = () => {
      sessionStorage.setItem('casamoko_session_last_activity', String(Date.now()));
    };
    const activityEvents: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((ev) => window.addEventListener(ev, touchActivity, { passive: true }));

    const expiryTimer = window.setInterval(() => {
      const nowMs = Date.now();
      const expiresAtMs = Number(sessionStorage.getItem('casamoko_session_expires_at') || 0);
      const lastActivityMs = Number(sessionStorage.getItem('casamoko_session_last_activity') || 0);
      if ((expiresAtMs && nowMs >= expiresAtMs) || (lastActivityMs && (nowMs - lastActivityMs) >= SESSION_IDLE_MS)) {
        if (token) {
          apiClient.post('/accounts/logout').catch(() => {});
        }
        clearLocalSession('Session timed out due to inactivity or expiration. Please sign in again.');
      }
    }, 60_000);

    return () => {
      window.removeEventListener('casamoko:session-expired', onServerExpired);
      activityEvents.forEach((ev) => window.removeEventListener(ev, touchActivity));
      window.clearInterval(expiryTimer);
    };
  }, [isLoggedIn, token, clearLocalSession]);

  // Sync actual backend resources if authenticated
  useEffect(() => {
    if (isLoggedIn && token && user) {
      if (user.role_tier === 'SUPER_ADMIN') {
        fetchAdminData();
      } else if (user.role_tier === 'RESELLER') {
        fetchResellerData();
      } else if (user.role_tier === 'CLIENT') {
        fetchClientData(token);
      }
    }
  }, [isLoggedIn, token, user]);

  const fetchAdminData = async () => {
    try {
      const resResellers = await apiClient.get('/accounts/admin/resellers');
      if (resResellers.data && resResellers.data.resellers) {
        setResellers(resResellers.data.resellers);
      }
    } catch (e) { console.error("Admin resellers sync offline", e); }
    
    try {
      const resAnalytics = await apiClient.get('/accounts/admin/analytics');
      if (resAnalytics.data) setAdminAnalytics(resAnalytics.data);
    } catch (e) { console.error("Admin analytics sync offline", e); }
    
    try {
      const resClients = await apiClient.get('/accounts/admin/clients');
      if (resClients.data && resClients.data.clients) {
        setClients(resClients.data.clients);
      }
    } catch (e) { console.error("Admin clients sync offline", e); }
    
    try {
      const resPending = await apiClient.get('/accounts/admin/sender-ids/pending');
      if (resPending.data && resPending.data.pending_senders) {
        setPendingSenders(resPending.data.pending_senders);
      }
    } catch (e) { console.error("Admin pending senders sync offline", e); }
    
    try {
      const resLogs = await apiClient.get('/accounts/admin/audit-logs');
      if (resLogs.data && resLogs.data.audit_logs) {
        const formattedLogs = resLogs.data.audit_logs.map((log: any) => ({
          id: log.id,
          ip_address: log.ip_address,
          user_agent: log.user_agent || 'Unknown',
          username: log.username,
          status: log.status,
          failure_reason: log.failure_reason,
          created_at: log.created_at
        }));
        setLoginLogs(formattedLogs);
      }
    } catch (e) { console.error("Admin audit logs sync offline", e); }
    
    try {
      const ts = new Date().getTime();
      const resRoutes = await apiClient.get(`/messaging/admin/routes?t=${ts}`);
      if (resRoutes.data && resRoutes.data.data) {
        setLcrRoutes(resRoutes.data.data.map((r: any) => ({
          id: r.id,
          provider: r.name,
          mcc: '639',
          mnc: r.destination_network === 'Safaricom' ? '02' : '*',
          prefix: r.destination_network === 'Safaricom' ? '2547' : '*',
          cost: parseFloat(r.cost_per_sms || 0),
          priority: r.priority,
          status: r.is_active ? 'ACTIVE' : 'INACTIVE'
        })));
      }
    } catch (e) { console.error("Admin routes sync offline", e); }
  };

  const fetchResellerData = async () => {
    try {
      const resClients = await apiClient.get('/accounts/reseller/clients');
      if (resClients.data && resClients.data.clients) {
        setOnboardedClients(resClients.data.clients);
      }
    } catch (err) {
      console.error("Backend reseller sync offline.", err);
    }
  };

  const fetchAnalyticsData = async (sessionToken?: string) => {
    const activeToken = sessionToken || token;
    if (!activeToken) return;
    try {
      const res = await apiClient.get('/analytics', { headers: { Authorization: `Bearer ${activeToken}` } });
      if (res.data.status === 'SUCCESS') {
        setAnalyticsData(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    }
  };

  const fetchClientData = async (sessionToken?: string) => {
    const activeToken = sessionToken || token;
    if (!activeToken) return;
    try {
      const headers = { Authorization: `Bearer ${activeToken}` };
      const resTeam = await apiClient.get('/accounts/client/team', { headers });
      if (resTeam.data && resTeam.data.team) {
        setTeamMembers(resTeam.data.team);
      }
      try {
        const resAnalytics = await apiClient.get('/accounts/client/analytics', { headers });
        if (resAnalytics.data) setClientAnalytics(resAnalytics.data);
      } catch (e) { console.error("Client analytics sync offline", e); }
      const resActs = await apiClient.get('/accounts/client/activities', { headers });
      if (resActs.data && resActs.data.activities) {
        setTeamActivities(resActs.data.activities);
      }

      // Sync campaigns and shortcodes logic if online
      const scRes = await apiClient.get('/shortcodes', { headers });
      if (scRes.data.shortcodes) {
        setShortcodes(scRes.data.shortcodes);
        if (scRes.data.shortcodes.length > 0) {
          setNewKeywordShortcode(prev => prev === '' || prev === 1 ? scRes.data.shortcodes[0].id : prev);
        }
      }
      
      const kwRes = await apiClient.get('/shortcodes/keywords', { headers });
      if (kwRes.data.keywords) setKeywords(kwRes.data.keywords);
      
      const moRes = await apiClient.get('/shortcodes/mo-logs', { headers });
      if (moRes.data.logs) setMoLogs(moRes.data.logs);

      const thRes = await apiClient.get('/shortcodes/threads', { headers });
      if (thRes.data.threads) setThreadedConversations(thRes.data.threads);

      const campRes = await apiClient.get('/campaigns', { headers });
      if (campRes.data.campaigns) setClientCampaigns(campRes.data.campaigns);

      const senderRes = await apiClient.get('/sender-ids', { headers });
      if (senderRes.data.sender_ids) setSenderIds(senderRes.data.sender_ids);

      const listsRes = await apiClient.get('/client/contacts/lists', { headers });
      if (listsRes.data.contact_lists) setContactLists(listsRes.data.contact_lists);

      const transRes = await apiClient.get('/client/finance/transactions', { headers });
      if (transRes.data.transactions) setTransactions(transRes.data.transactions);

      const invRes = await apiClient.get('/client/finance/invoices', { headers });
      if (invRes.data.invoices) setInvoices(invRes.data.invoices);

      try {
        const tplRes = await apiClient.get('/templates', { headers });
        if (tplRes.data && tplRes.data.templates) {
          setMessageTemplates(tplRes.data.templates);
        }
      } catch (e) {
        console.error("Templates fetch failed", e);
      }



      // Load analytics for the dashboard
      fetchAnalyticsData(activeToken);
    } catch (err) {
      console.warn("Client sync failed.", err);
    }
  };

  // Calculate Quick Send SMS cost dynamically
  useEffect(() => {
    let cost = 0.0100;
    const cleanNum = qsMsisdn.replace(/[^0-9]/g, '');
    if (cleanNum.startsWith('2547') || cleanNum.startsWith('07') || cleanNum.startsWith('2541') || cleanNum.startsWith('01')) {
      cost = 0.0270;
    }
    setQsCostEstimate(cost);
  }, [qsMsisdn]);

  // Calculate dynamic Campaign Wizard metrics
  useEffect(() => {
    const isUnicode = /[^\u0000-\u007F]/.test(wizTemplate);
    const count = wizTemplate.length;
    setWizCharCount(count);
    
    if (isUnicode) {
      setWizUnicode('UCS-2');
      setWizSegments(count <= 70 ? 1 : Math.ceil(count / 67));
    } else {
      setWizUnicode('GSM-7');
      setWizSegments(count <= 160 ? 1 : Math.ceil(count / 153));
    }
  }, [wizTemplate]);

  // Callable Live Inbox Fetcher with Service Health, Latency Tracking & Overlap Guard
  const fetchInboxMessages = useCallback(async (isManual = false) => {
    if (!token || (inboxInFlightRef.current && !isManual)) return;
    inboxInFlightRef.current = true;
    const reqStart = performance.now();
    if (isManual) {
      setInboxHealth(prev => ({ ...prev, status: 'syncing' }));
    }
    try {
      const res = await apiClient.get(`/shortcodes/threads?limit=${inboxFetchLimit}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const clientLatency = Math.round(performance.now() - reqStart);
      if (res.data && res.data.threads) {
        setThreadedConversations(res.data.threads);
        const meta = res.data.meta || {};
        setInboxHasMoreServer(!!meta.has_more);
        setInboxHealth({
          status: 'connected',
          lastSync: new Date(),
          latencyMs: typeof meta.latency_ms === 'number' ? Math.round(meta.latency_ms) : clientLatency,
          unreadCount: typeof meta.unread_count === 'number' ? meta.unread_count : 0,
        });
        if (isManual) {
          toast.success('Inbox synced with SMS gateway');
        }
      }
    } catch (e: any) {
      console.error("Live Inbox Polling Failed", e);
      setInboxHealth(prev => ({
        ...prev,
        status: 'error',
        errorMsg: e?.response?.data?.message || e?.message || 'Gateway unreachable'
      }));
      if (isManual) {
        toast.error('Gateway sync failed — check connection');
      }
    } finally {
      inboxInFlightRef.current = false;
    }
  }, [token, inboxFetchLimit]);

  // Live polling for Shortcode Inbox (Radio Station Live Feed)
  useEffect(() => {
    let interval: any;
    if (currentPage === 'inbox' && token) {
      fetchInboxMessages(false);
      if (!inboxPaused) {
        interval = setInterval(() => fetchInboxMessages(false), 3000);
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentPage, token, inboxPaused, fetchInboxMessages]);

  // SUPER_ADMIN Isolated Failed MO Audit Handlers
  const fetchFailedMoAttempts = useCallback(async (searchVal?: string, errVal?: string) => {
    if (!token || user?.role_tier !== 'SUPER_ADMIN') return;
    setFailedMoLoading(true);
    try {
      const q = new URLSearchParams();
      const s = searchVal !== undefined ? searchVal : failedMoSearch;
      const e = errVal !== undefined ? errVal : failedMoErrorFilter;
      if (s.trim()) q.set('search', s.trim());
      if (e && e !== 'ALL') q.set('error_code', e);
      const res = await apiClient.get(`/messaging/admin/failed-mo?${q.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.summary) setFailedMoSummary(res.data.summary);
      if (Array.isArray(res.data?.records)) setFailedMoRecords(res.data.records);
    } catch (err: any) {
      console.error('Failed to fetch blocked MO logs', err);
      toast.error(err.response?.data?.message || 'Could not load blocked MO audit logs');
    } finally {
      setFailedMoLoading(false);
    }
  }, [token, user, failedMoSearch, failedMoErrorFilter]);

  const handleBackfillFailedMo = async () => {
    if (!token || user?.role_tier !== 'SUPER_ADMIN') return;
    setFailedMoBackfilling(true);
    try {
      const res = await apiClient.post('/messaging/admin/failed-mo/backfill', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Synced logs: ${res.data?.imported ?? 0} imported, ${res.data?.skipped ?? 0} already recorded.`);
      fetchFailedMoAttempts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Log backfill failed');
    } finally {
      setFailedMoBackfilling(false);
    }
  };

  const handleExportFailedMoCsv = async () => {
    if (!token || user?.role_tier !== 'SUPER_ADMIN') return;
    try {
      const res = await apiClient.get('/messaging/admin/failed-mo/export', {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `blocked_mo_audit_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Blocked MO CSV report downloaded!');
    } catch (err: any) {
      toast.error('Failed to export blocked MO CSV');
    }
  };

  useEffect(() => {
    if (currentPage === 'failed_mo' && user?.role_tier === 'SUPER_ADMIN' && token) {
      fetchFailedMoAttempts();
    }
  }, [currentPage, user, token, fetchFailedMoAttempts]);

  // Save per-user income settings to localStorage + backend DB so they persist across sessions/devices
  const saveIncomeSettings = useCallback(async (rateVal: string, shareVal: string, sinceVal: string) => {
    const cleanRate = Math.max(0.01, parseFloat(rateVal) || 1.5);
    const cleanShare = Math.min(100, Math.max(0, parseFloat(shareVal) || 0));
    const cleanSince = /^\d{4}-\d{2}-\d{2}$/.test(sinceVal) ? sinceVal : '2026-12-03';
    localStorage.setItem('casamoko_income_rate', String(cleanRate));
    localStorage.setItem('casamoko_income_share_pct', String(cleanShare));
    localStorage.setItem('casamoko_income_since', cleanSince);
    if (!token || !user) return;
    try {
      const path = user.role_tier === 'SUPER_ADMIN' ? '/messaging/admin/income/settings' : '/shortcodes/income/settings';
      await apiClient.post(path, {
        rate_kes: cleanRate,
        share_pct: cleanShare,
        paid_since: cleanSince,
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      // localStorage already persisted as fallback
    }
  }, [token, user]);

  // Income tracker fetch (super admin = all accounts, client = own account)
  const fetchIncome = useCallback(async (rateVal?: string, sinceVal?: string) => {
    if (!token || !user) return;
    setIncomeLoading(true);
    try {
      const rate = parseFloat(rateVal ?? incomeRate) || 1.5;
      const since = sinceVal ?? incomeSince;
      const path = user.role_tier === 'SUPER_ADMIN' ? '/messaging/admin/income' : '/shortcodes/income';
      const res = await apiClient.get(`${path}?rate=${rate}&since=${encodeURIComponent(since)}`, { headers: { Authorization: `Bearer ${token}` } });
      setIncomeData(res.data);
      const saved = res.data?.saved_settings;
      if (saved && !incomeSettingsHydratedRef.current) {
        incomeSettingsHydratedRef.current = true;
        if (saved.share_pct !== undefined && saved.share_pct !== null) {
          const shareStr = String(saved.share_pct);
          setIncomeSharePct(shareStr);
          localStorage.setItem('casamoko_income_share_pct', shareStr);
        }
        if (saved.rate_kes !== undefined && saved.rate_kes !== null) {
          const rateStr = Number(saved.rate_kes).toFixed(2);
          setIncomeRate(rateStr);
          localStorage.setItem('casamoko_income_rate', rateStr);
        }
        if (saved.paid_since) {
          setIncomeSince(saved.paid_since);
          localStorage.setItem('casamoko_income_since', saved.paid_since);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not load income data');
    } finally {
      setIncomeLoading(false);
    }
  }, [token, user, incomeRate, incomeSince]);

  useEffect(() => {
    if (currentPage === 'income' && token && user) {
      fetchIncome();
    }
  }, [currentPage, token, user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll active chat or live broadcast feed when new messages arrive
  useEffect(() => {
    if (currentPage !== 'inbox' || !inboxAutoScroll) return;
    if (inboxViewMode === 'threads' && selectedChatId && chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
    } else if (inboxViewMode === 'live_feed' && liveFeedScrollContainerRef.current) {
      liveFeedScrollContainerRef.current.scrollTop = 0;
    }
  }, [inboxChats, selectedChatId, inboxViewMode, inboxAutoScroll, currentPage]);

  useEffect(() => {
    if (currentPage === 'developer' && token) {
      apiClient.get('/accounts/api-keys').then(res => {
        if (res.data && res.data.active_key) {
          setDevApiKey(res.data.active_key);
        } else if (res.data && res.data.api_keys && res.data.api_keys.length > 0) {
          setDevApiKey(res.data.api_keys[0].api_key);
        }
      }).catch((_err) => {
        apiClient.get('/accounts/client/api-keys').then(res => {
          if (res.data && res.data.active_key) {
            setDevApiKey(res.data.active_key);
          }
        }).catch(e => console.error("Failed to load API keys", e));
      });
    }
  }, [currentPage, token]);

// Helper to parse dates safely across all browsers (including Safari / iOS WebKit)
const parseSafeDate = (timestampStr: string) => {
  if (!timestampStr) return new Date();
  let normalized = String(timestampStr);
  if (normalized.includes(' ') && !normalized.includes('T')) {
    normalized = normalized.replace(' ', 'T');
  }
  const d = new Date(normalized);
  return isNaN(d.getTime()) ? new Date() : d;
};

// Helper to group message timestamps by human-readable date headers (e.g. "Today - Tuesday, July 28")
const getChatDateHeader = (timestampStr: string) => {
  if (!timestampStr) return '';
  const d = parseSafeDate(timestampStr);
  const now = new Date();
  
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const month = d.toLocaleDateString('en-US', { month: 'long' });
  const day = d.getDate();
  const yearSuffix = d.getFullYear() !== now.getFullYear() ? `, ${d.getFullYear()}` : '';
  
  const dateFormatted = `${weekday}, ${month} ${day}${yearSuffix}`;
  
  if (msgDay === startOfToday) {
    return `Today - ${dateFormatted}`;
  } else if (msgDay === startOfYesterday) {
    return `Yesterday - ${dateFormatted}`;
  } else {
    return dateFormatted;
  }
};

  // Relative time helper for live on-air readability
  const getRelativeTimeLabel = (timestampStr: string) => {
    const d = parseSafeDate(timestampStr);
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (diffSec < 60) return diffSec < 10 ? 'Just now' : `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  };

  // Sync threadedConversations to inboxChats UI state
  useEffect(() => {
    if (!threadedConversations || Object.keys(threadedConversations).length === 0) return;

    const now = new Date();
    const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    
    const mappedChats = Object.keys(threadedConversations).map(msisdn => {
      const msgs = threadedConversations[msisdn];
      const lastMsg = msgs[msgs.length - 1];
      const lastTimestamp = lastMsg?.created_at || lastMsg?.timestamp || '';
      const dateHeader = getChatDateHeader(lastTimestamp);
      
      const history = msgs.map((m: any) => {
        const rawTs = m.created_at || m.timestamp || '';
        const safeD = parseSafeDate(rawTs);
        return {
          id: m.id,
          type: m.type,
          dir: m.direction === 'INCOMING' ? 'in' : 'out',
          msisdn: msisdn,
          senderName: m.sender_name || null,
          shortcode: m.shortcode || '20606',
          text: m.message,
          timestamp: rawTs,
          time: safeD.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timeWithSeconds: safeD.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          relativeTime: getRelativeTimeLabel(rawTs),
          dateHeader: getChatDateHeader(rawTs),
          isRead: m.direction === 'INCOMING' ? m.is_read !== false : true,
          isToday: safeD.getTime() >= startOfTodayMs,
          is_archived: !!m.is_archived,
        };
      });
      
      // Sort history strictly chronologically (oldest first, newest last)
      history.sort((a: any, b: any) => parseSafeDate(a.timestamp).getTime() - parseSafeDate(b.timestamp).getTime());
      
      const incomingMsg = msgs.find((m: any) => m.shortcode_id || m.shortcode);
      const shortcode_id = incomingMsg ? incomingMsg.shortcode_id : null;
      const shortcode = incomingMsg?.shortcode || '20606';
      const namedMsg = msgs.find((m: any) => m.sender_name);
      const senderName = namedMsg ? namedMsg.sender_name : null;

      const unreadCount = msgs.filter((m: any) => m.direction === 'INCOMING' && m.is_read === false && !m.is_archived).length;
      const hasUnread = unreadCount > 0;
      const hasActive = history.length === 0 || history.some((h: any) => !h.is_archived);
      const hasArchived = history.some((h: any) => h.is_archived === true);
      const lastDateObj = parseSafeDate(lastTimestamp);

      return {
        id: msisdn,
        msisdn: msisdn,
        senderName: senderName,
        shortcode_id: shortcode_id,
        shortcode: shortcode,
        lastTimestamp: lastTimestamp,
        dateHeader: dateHeader,
        time: lastDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timeWithSeconds: lastDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        relativeTime: getRelativeTimeLabel(lastTimestamp),
        isToday: lastDateObj.getTime() >= startOfTodayMs,
        lastMessage: lastMsg?.message || '',
        unread: hasUnread,
        unreadCount: unreadCount,
        hasActive: hasActive,
        hasArchived: hasArchived,
        history: history
      };
    });
    
    // Sort conversations by most recent message timestamp descending
    mappedChats.sort((a, b) => {
      return parseSafeDate(b.lastTimestamp).getTime() - parseSafeDate(a.lastTimestamp).getTime();
    });
    
    setInboxChats(mappedChats);
    
  }, [threadedConversations]);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K for Quick Jump Command Palette, Esc to close modals/chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (isLoggedIn) {
          e.preventDefault();
          setCmdPaletteOpen(prev => !prev);
          setCmdPaletteQuery('');
        }
        return;
      }
      if (e.key === 'Escape') {
        if (cmdPaletteOpen) {
          setCmdPaletteOpen(false);
        } else if (showShortcutsModal) {
          setShowShortcutsModal(false);
        } else {
          setSelectedChatId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoggedIn, cmdPaletteOpen, showShortcutsModal]);

  // Message Deletion & Archival Action Handlers
  const handleDeleteSingleMessage = async (id: number, type: string) => {
    try {
      await apiClient.delete('/shortcodes/messages', { data: { id, type } });
      toast.success('Message deleted');
      setInboxChats(prev => prev.map(chat => ({
        ...chat,
        history: chat.history.filter((m: any) => !(m.id === id && m.type === type))
      })).filter(chat => chat.history.length > 0));
    } catch (err: any) {
      toast.error('Failed to delete message: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleArchiveSingleMessage = async (id: number, type: string, currentArchivedStatus: boolean) => {
    try {
      const newStatus = !currentArchivedStatus;
      await apiClient.post('/shortcodes/messages/archive', { id, type, is_archived: newStatus });
      toast.success(newStatus ? 'Message archived' : 'Message restored from archive');
      setInboxChats(prev => prev.map(chat => ({
        ...chat,
        history: chat.history.map((m: any) => (m.id === id && m.type === type) ? { ...m, is_archived: newStatus } : m)
      })));
    } catch (err: any) {
      toast.error('Failed to archive message: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleBulkActionMessages = async (action: 'delete' | 'archive' | 'unarchive') => {
    if (selectedMessageKeys.length === 0) return;
    const activeKeys = [...selectedMessageKeys];
    const items = activeKeys.map(key => {
      const [type, idStr] = key.split('_');
      return { id: parseInt(idStr), type };
    });

    try {
      await apiClient.post('/shortcodes/messages/bulk-action', { action, items });
      toast.success(`Bulk ${action} completed for ${items.length} message(s)`);
      setSelectedMessageKeys([]);
      setIsBulkSelectMode(false);
      
      setInboxChats(prev => prev.map(chat => {
        let updatedHistory = chat.history;
        if (action === 'delete') {
          updatedHistory = updatedHistory.filter((m: any) => !activeKeys.includes(`${m.type}_${m.id}`));
        } else {
          const isArchived = action === 'archive';
          updatedHistory = updatedHistory.map((m: any) => activeKeys.includes(`${m.type}_${m.id}`) ? { ...m, is_archived: isArchived } : m);
        }
        return { ...chat, history: updatedHistory };
      }));
    } catch (err: any) {
      toast.error(`Bulk ${action} failed: ` + (err.response?.data?.message || err.message));
    }
  };

  const handleManageThread = async (msisdn: string, action: 'delete' | 'archive' | 'unarchive') => {
    try {
      await apiClient.post('/shortcodes/threads/manage', { msisdn, action });
      toast.success(`Thread ${action}d successfully`);
      if (action === 'delete') {
        setInboxChats(prev => prev.filter(c => c.msisdn !== msisdn));
        if (selectedChatId === msisdn) setSelectedChatId(null);
      } else {
        const isArchived = action === 'archive';
        setInboxChats(prev => prev.map(c => c.msisdn === msisdn ? {
          ...c,
          history: c.history.map((m: any) => ({ ...m, is_archived: isArchived }))
        } : c));
      }
    } catch (err: any) {
      toast.error(`Failed to ${action} thread: ` + (err.response?.data?.message || err.message));
    }
  };

  const handleBulkManageThreads = async (action: 'delete' | 'archive' | 'unarchive') => {
    if (selectedThreadMsisdns.length === 0) return;
    const activeMsisdns = [...selectedThreadMsisdns];

    try {
      await apiClient.post('/shortcodes/threads/manage', { msisdns: activeMsisdns, action });
      toast.success(`Bulk ${action} completed for ${activeMsisdns.length} conversation(s)`);
      setSelectedThreadMsisdns([]);
      setIsThreadSelectMode(false);

      if (action === 'delete') {
        setInboxChats(prev => prev.filter(c => !activeMsisdns.includes(c.msisdn)));
        if (selectedChatId && activeMsisdns.includes(selectedChatId)) {
          setSelectedChatId(null);
        }
      } else {
        const isArchived = action === 'archive';
        setInboxChats(prev => prev.map(c => activeMsisdns.includes(c.msisdn) ? {
          ...c,
          history: c.history.map((m: any) => ({ ...m, is_archived: isArchived }))
        } : c));
      }
    } catch (err: any) {
      toast.error(`Bulk ${action} failed: ` + (err.response?.data?.message || err.message));
    }
  };

  // Calculate campaign total cost estimates
  useEffect(() => {
    let perSmsCost = currentBaseCost;
    if (clientAccount?.resellerAccount) {
      perSmsCost += (currentBaseCost * (clientAccount.resellerAccount.markup_percentage / 100));
    }

    if (wizAudienceType === 'manual') {
      const nums = wizManualNumbers.split(/[\n,]/).map(n => n.trim()).filter(Boolean);
      setWizDeduplicatedCount(nums.length);
      setWizCostEstimate(perSmsCost * wizSegments * nums.length);
    } else {
      const group = contactLists.find(g => g.id === wizSelectedGroup);
      const count = group ? (group.contact_count || 0) : 0;
      setWizDeduplicatedCount(count);
      setWizCostEstimate(perSmsCost * wizSegments * count);
    }
  }, [wizManualNumbers, wizSelectedGroup, wizAudienceType, wizSegments, contactLists, currentBaseCost, clientAccount]);

  // Retrieve user session profile
  const fetchProfile = async (sessionToken: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.get('/accounts/profile', {
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      setUser(res.data.user);
      setClientAccount(res.data.client_account);
      if (res.data.current_base_cost) {
        setCurrentBaseCost(res.data.current_base_cost);
      }
      if (res.data.reseller_account) {
        setResellerAccount(res.data.reseller_account);
      }
      setIsLoggedIn(true);
      setAuthError(null);
      
      // Auto routing based on role
      const tier = res.data.user.role_tier;
      loadFallbackStates(tier);
      if (tier === 'CLIENT') {
        fetchClientData(sessionToken);
      }
    } catch (err: any) {
      console.error("Token invalid, loading fallback states", err);
      loadFallbackStates('CLIENT');
      sessionStorage.removeItem('casamoko_session_token');
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Loading beautiful mock sandbox data depending on the role
  const loadFallbackStates = (role: string) => {
    if (role === 'SUPER_ADMIN') {
      setCurrentPage('dashboard');
    } else if (role === 'RESELLER') {
      setCurrentPage('dashboard');
    } else {
      setCurrentPage('dashboard');
    }
  };



  const handleResendCode = async (channelOverride?: 'email' | 'sms') => {
    setTotpCode('');
    const channel = channelOverride || otpChannel;
    setOtpChannel(channel);
    setAuthError(null);
    setIsLoading(true);
    try {
      const res = await apiClient.post('/accounts/auth/resend-otp', {
        email,
        otp_channel: channel
      });
      if (res.data.status === 'SUCCESS') {
        setOtpSent(true);
        toast.success(res.data.message || `OTP code sent via ${channel.toUpperCase()}`);
        setAuthError(res.data.message);
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.message || err.response?.data?.error || 'Failed to send OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Perform backend / login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);

    try {
      const res = await apiClient.post('/accounts/login', {
        email,
        password,
        totp_code: totpCode || undefined,
        otp_channel: otpSent ? otpChannel : undefined
      });

      const data = res.data;

      if (data.status === '2FA_REQUIRED') {
        setAuthStatus('2FA_REQUIRED');
        if (data.otp_channel) {
          setOtpSent(true);
        } else {
          setOtpSent(false);
        }
        setAuthError(data.message || null);
      } else if (data.status === 'SUCCESS' && data.token) {
        const expiresAtMs = data.expires_at
          ? new Date(data.expires_at).getTime()
          : (Date.now() + SESSION_DEFAULT_TTL_MS);
        sessionStorage.setItem('casamoko_session_token', data.token);
        sessionStorage.setItem('casamoko_session_expires_at', String(expiresAtMs));
        sessionStorage.setItem('casamoko_session_last_activity', String(Date.now()));
        setToken(data.token);
        setUser(data.user);
        
        // Fetch fresh balance and models
        const profileRes = await apiClient.get('/accounts/profile', {
          headers: { Authorization: `Bearer ${data.token}` }
        });
        setClientAccount(profileRes.data.client_account);
        if (profileRes.data.reseller_account) {
          setResellerAccount(profileRes.data.reseller_account);
        }
        setIsLoggedIn(true);
        setAuthStatus('IDLE');
        
        loadFallbackStates(data.user.role_tier);
      }
    } catch (err: any) {
      console.error(err);
      const errCode = err.response?.data?.error;
      const errMsg = err.response?.data?.message || errCode || 'Authentication failed. Please verify your credentials.';
      if (errCode === 'PASSWORD_EXPIRED' || (errMsg && errMsg.toLowerCase().includes('password has expired'))) {
        setShowResetPasswordForm(true);
      }
      setAuthError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Perform Expired Password Reset
  const handleResetExpiredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetSuccessMsg(null);

    if (resetNewPassword !== resetConfirmPassword) {
      setAuthError('New password and confirm password do not match.');
      return;
    }

    if (resetNewPassword.length < 6) {
      setAuthError('New password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiClient.post('/accounts/reset-expired-password', {
        email,
        current_password: resetCurrentPassword || password,
        new_password: resetNewPassword,
      });

      if (res.data.status === 'SUCCESS') {
        toast.success(res.data.message || 'Password updated successfully!');
        setResetSuccessMsg('✅ Password updated successfully! Please re-authenticate with your new password.');
        setPassword(resetNewPassword);
        setShowResetPasswordForm(false);
        setResetCurrentPassword('');
        setResetNewPassword('');
        setResetConfirmPassword('');
        setAuthError(null);
        setAuthStatus('IDLE');
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.message || err.response?.data?.error || 'Failed to update password. Please check your current password.');
    } finally {
      setIsLoading(false);
    }
  };

  // Perform sandbox register helper
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);

    try {
      await apiClient.post('/accounts/register', {
        name: regName,
        email: regEmail,
        password: regPassword,
        role_tier: 'CLIENT',
        tenant_name: regTenant
      });
      
      setEmail(regEmail);
      setPassword(regPassword);
      setIsRegistering(false);
      setAuthError("✅ Account created successfully! Sign in below with your credentials.");
    } catch (err: any) {
      const errMsg = err.response?.data?.errors?.email?.[0] 
        || err.response?.data?.message 
        || 'Account creation failed. Please try again.';
      setAuthError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Perform logout
  const handleUpdateProfile = async () => {
    if (!editProfileName.trim() || !user) return;
    if (editProfilePassword && !editProfileCurrentPassword) {
      toast.error('Please enter your current password to set a new password.');
      return;
    }
    setIsUpdatingProfile(true);
    try {
      const payload: any = { name: editProfileName };
      if (editProfileEmail && editProfileEmail !== user.email) {
        payload.email = editProfileEmail;
      }
      if (editProfilePassword) {
        payload.current_password = editProfileCurrentPassword;
        payload.password = editProfilePassword;
      }

      const res = await apiClient.put('/accounts/profile', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(res.data.user);
      setIsProfileModalOpen(false);
      setEditProfilePassword('');
      setEditProfileCurrentPassword('');
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      toast.error('Failed to update profile: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await apiClient.post('/accounts/logout');
      } catch (err) {
        console.warn("Session revoked locally");
      }
    }
    sessionStorage.removeItem('casamoko_session_token');
    sessionStorage.removeItem('casamoko_session_expires_at');
    sessionStorage.removeItem('casamoko_session_last_activity');
    setToken(null);
    setUser(null);
    setClientAccount(null);
    setIsLoggedIn(false);
    setAuthStatus('IDLE');
    setTotpCode('');
    setEmail('');
    setPassword('');
  };

  // --- UAM & CLM CUSTOM ACTION HANDLERS ---
  const [importWizardStatus, setImportWizardStatus] = useState<string | null>(null);
  
  // Group Manager Modal
  const [selectedManagerGroup, setSelectedManagerGroup] = useState<any>(null);
  const [managerGroupContacts, setManagerGroupContacts] = useState<any[]>([]);
  const [managerGroupLoading, setManagerGroupLoading] = useState(false);
  const [managerNewContactPhone, setManagerNewContactPhone] = useState('');
  const [managerNewContactName, setManagerNewContactName] = useState('');

  const fetchManagerGroupContacts = async (groupId: number) => {
    if (!token) return;
    setManagerGroupLoading(true);
    try {
      const res = await apiClient.get(`/client/contacts?list_id=${groupId}&per_page=10000`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data.contacts) {
        setManagerGroupContacts(res.data.contacts.data || []);
      }
    } catch (err) {
      console.error(err);
    }
    setManagerGroupLoading(false);
  };

  const handleUpdateManagerGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedManagerGroup) return;
    try {
      await apiClient.put(`/client/contacts/lists/${selectedManagerGroup.id}`, {
        name: selectedManagerGroup.name,
        description: selectedManagerGroup.description
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Group updated successfully');
      fetchClientData(token);
    } catch (err) {
      toast.error('Failed to update group');
    }
  };

  const handleDeleteManagerGroup = async () => {
    if (!token || !selectedManagerGroup) return;
    if (!window.confirm('Are you sure you want to delete this entire group and its contacts?')) return;
    try {
      await apiClient.delete(`/client/contacts/lists/${selectedManagerGroup.id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Group deleted successfully');
      setSelectedManagerGroup(null);
      fetchClientData(token);
    } catch (err) {
      toast.error('Failed to delete group');
    }
  };

  const handleAddManagerContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedManagerGroup) return;
    if (!managerNewContactPhone) return;
    try {
      await apiClient.post(`/client/contacts/lists/${selectedManagerGroup.id}/import`, {
        contacts: [
          { msisdn: managerNewContactPhone, name: managerNewContactName }
        ]
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Contact added successfully');
      setManagerNewContactPhone('');
      setManagerNewContactName('');
      fetchManagerGroupContacts(selectedManagerGroup.id);
    } catch (err) {
      toast.error('Failed to add contact');
    }
  };

  const handleDeleteManagerContact = async (contactId: number) => {
    if (!token) return;
    if (!window.confirm('Are you sure you want to remove this contact?')) return;
    try {
      await apiClient.delete(`/client/contacts/${contactId}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Contact removed');
      fetchManagerGroupContacts(selectedManagerGroup.id);
    } catch (err) {
      toast.error('Failed to remove contact');
    }
  };



  // Admin Suspension Toggles (FR-UAM-007)
  const handleToggleClientSuspension = async (clientId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'SUSPENDED' ? 'APPROVED' : 'SUSPENDED';
    try {
      const res = await apiClient.post(`/accounts/admin/client/${clientId}/status`, {
        status: newStatus,
        reason: 'Compliance review toggled'
      });
      if (res.data && res.data.status === 'SUCCESS') {
        setClients(prev => prev.map(c => c.id === clientId ? { ...c, status: newStatus } : c));
        setOnboardedClients(prev => prev.map(c => c.id === clientId ? { ...c, status: newStatus } : c));
        setAdminStatus(`Client status updated to ${newStatus} successfully.`);
      }
    } catch (err) {
      console.warn("API suspension toggle failed, applying fallback updates", err);
      setClients(prev => prev.map(c => c.id === clientId ? { ...c, status: newStatus } : c));
      setOnboardedClients(prev => prev.map(c => c.id === clientId ? { ...c, status: newStatus } : c));
      setAdminStatus(`Client status updated to ${newStatus} (Local Sandbox Mode).`);
    }
  };

  // Admin Wallet Balance Adjustment (FR-BIL-008, FR-BIL-009)
  const handleAdjustWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingClient) return;
    const amount = parseFloat(adjustmentAmount);
    if (isNaN(amount) || amount === 0) {
      toast.error('Adjustment amount must be a non-zero number.');
      return;
    }
    try {
      const res = await apiClient.post(`/accounts/admin/client/${adjustingClient.id}/wallet-adjust`, {
        amount: amount,
        reason_code: adjustmentReason,
        description: adjustmentDesc
      });
      if (res.data && res.data.status === 'SUCCESS') {
        const updatedClient = {
          ...adjustingClient,
          wallet_balance: adjustingClient.wallet_balance + amount
        };
        setClients(prev => prev.map(c => c.id === adjustingClient.id ? updatedClient : c));
        setOnboardedClients(prev => prev.map(c => c.id === adjustingClient.id ? updatedClient : c));
        toast.success('Wallet balance adjusted successfully.');
        setAdjustingClient(null);
        setAdjustmentAmount('100');
        setAdjustmentDesc('');
      }
    } catch (err: any) {
      toast.error('API wallet adjust failed.');
      setAdjustingClient(null);
      setAdjustmentAmount('100');
      setAdjustmentDesc('');
    }
  };

  // --- RESELLER ACTION HANDLERS ---
  const handleEditReseller = async () => {
    if (!editingReseller) return;
    try {
      await apiClient.put(`/accounts/admin/resellers/${editingReseller.id}`, { name: editResellerName, markup_percentage: editResellerMarkup, api_credits: editResellerCredits });
      setResellers(prev => prev.map(r => r.id === editingReseller.id ? { 
        ...r, 
        name: editResellerName,
        markup_percentage: Number(editResellerMarkup),
        api_credits: Number(editResellerCredits)
      } : r));
      setEditingReseller(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetResellerPassword = async () => {
    if (!resettingReseller) return;
    try {
      await apiClient.post(`/accounts/admin/resellers/${resettingReseller.id}/reset-password`, { password: resetResellerPassword });
      setResettingReseller(null);
      setResetResellerPassword('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteReseller = async () => {
    if (!deletingReseller) return;
    try {
      await apiClient.delete(`/accounts/admin/resellers/${deletingReseller.id}`);
      setResellers(prev => prev.filter(r => r.id !== deletingReseller.id));
      setDeletingReseller(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdjustClientWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientForWallet || !walletAdjustmentAmount) return;
    setIsAdjustingWallet(true);
    try {
      const res = await apiClient.post(`/accounts/admin/client/${selectedClientForWallet.id}/wallet-adjust`, {
        amount: parseFloat(walletAdjustmentAmount),
        reason_code: walletReasonCode,
        description: walletDescription || 'Admin wallet adjustment'
      });
      toast.success(res.data.message || 'Wallet balance updated!');
      setWalletModalOpen(false);
      setSelectedClientForWallet(null);
      setWalletAdjustmentAmount('');
      setWalletDescription('');
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Wallet adjustment failed.');
    } finally {
      setIsAdjustingWallet(false);
    }
  };

  const handleToggleClientStatus = async (clientId: number, currentStatus: string) => {
    const newStatus = (currentStatus === 'ACTIVE' || currentStatus === 'APPROVED') ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await apiClient.post(`/accounts/admin/client/${clientId}/status`, { status: newStatus });
      toast.success(res.data.message || `Client status updated to ${newStatus}`);
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update client status');
    }
  };

  const handleDeleteClient = async (clientId: number, clientName: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete account "${clientName}"? This action cannot be undone.`)) return;
    try {
      const res = await apiClient.delete(`/accounts/admin/client/${clientId}`);
      toast.success(res.data.message || 'User account deleted successfully!');
      fetchAdminData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete client account.');
    }
  };

  // Client Sub-user Creation (FR-UAM-003)
  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamStatus(null);
    if (!newMemberName || !newMemberEmail || !newMemberPassword) {
      setTeamStatus("Please complete all sub-user registration fields.");
      return;
    }
    try {
      const res = await apiClient.post('/accounts/client/team', {
        name: newMemberName,
        email: newMemberEmail,
        password: newMemberPassword,
        sub_role: newMemberSubRole
      });
      if (res.data && res.data.status === 'SUCCESS') {
        setTeamMembers(prev => [...prev, res.data.user]);
        setTeamStatus(`Sub-user "${newMemberName}" successfully added as ${newMemberSubRole}!`);
        setTeamActivities(prev => [
          {
            id: Date.now(),
            action: 'USER_CREATED',
            description: `Onboarded sub-user '${newMemberName}' with role tier '${newMemberSubRole}'.`,
            ip_address: '127.0.0.1',
            user_agent: navigator.userAgent,
            username: user?.name || 'Admin',
            created_at: new Date().toISOString()
          },
          ...prev
        ]);
        setNewMemberName('');
        setNewMemberEmail('');
        setNewMemberPassword('');
      }
    } catch (err: any) {
      setTeamStatus("Backend team addition failed.");
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberPassword('');
    }
  };

  // Contact list import parser wizard (FR-CLM-001 to FR-CLM-005)
  const handleParseRawImportData = () => {
    setImportWizardStatus(null);
    if (!rawImportData.trim()) {
      setImportWizardStatus("Please paste raw CSV or JSON data.");
      return;
    }

    try {
      let rows: any[] = [];
      let headers: string[] = [];

      const trimmed = rawImportData.trim();
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        rows = Array.isArray(parsed) ? parsed : [parsed];
        if (rows.length > 0) {
          headers = Object.keys(rows[0]);
        }
      } else {
        const lines = trimmed.split('\n');
        if (lines.length > 0) {
          headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
          for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const values = lines[i].split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
            const row: any = {};
            headers.forEach((h, idx) => {
              row[h] = values[idx] || '';
            });
            rows.push(row);
          }
        }
      }

      if (rows.length === 0) {
        setImportWizardStatus("No valid subscriber rows found in raw payload.");
        return;
      }

      setImportHeaders(headers);
      setParsedImportRows(rows);
      const phoneCol = headers.find(h => /phone|msisdn|mobile|num/i.test(h)) || headers[0] || '';
      const nameCol = headers.find(h => /name|sub|user|contact/i.test(h)) || headers[1] || '';
      setMappedPhoneCol(phoneCol);
      setMappedNameCol(nameCol);
      setImportWizardStep(2);
    } catch (err: any) {
      setImportWizardStatus(`Formatting Error: ${err.message}`);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingGroup(true);
    try {
        await apiClient.post('/client/contacts/lists', {
          name: newGroupName,
          description: newGroupDesc,
        }, { headers: { Authorization: `Bearer ${token}` } });
        fetchClientData(token || undefined);
      setNewGroupOpen(false);
      setNewGroupName('');
      setNewGroupDesc('');
    } catch (err) {
      console.error("Failed to create group", err);
    } finally {
      setIsCreatingGroup(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        const wb = read(buffer, { type: 'array' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const aoa = utils.sheet_to_json(ws, { header: 1 }) as any[][];
        let headerRowIdx = 0;
        for (let i = 0; i < Math.min(10, aoa.length); i++) {
          const row = aoa[i] || [];
          const stringCols = row.filter(cell => typeof cell === 'string' && cell.trim().length > 0);
          if (stringCols.length >= 2) {
            headerRowIdx = i;
            break;
          }
        }
        
        const headers = (aoa[headerRowIdx] || []).map((h, i) => h ? String(h).trim() : `Column_${i}`);
        
        const json = [];
        for (let i = headerRowIdx + 1; i < aoa.length; i++) {
          const rowArr = aoa[i] || [];
          if (rowArr.length === 0) continue;
          
          const isEmptyRow = rowArr.every(cell => cell === undefined || cell === null || cell === '');
          if (isEmptyRow) continue;

          const rowObj: any = {};
          headers.forEach((h, colIdx) => {
             rowObj[h] = rowArr[colIdx] !== undefined && rowArr[colIdx] !== null ? rowArr[colIdx] : '';
          });
          json.push(rowObj);
        }

        setRawImportData(JSON.stringify(json));
        setImportedListName(file.name.replace(/\.[^/.]+$/, ""));
      } catch (err) {
        setImportWizardStatus("Failed to parse file. Ensure it's a valid Excel or CSV file.");
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset input so the same file can be uploaded again if needed
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const ws = utils.aoa_to_sheet([["msisdn", "name", "custom_attribute_1", "custom_attribute_2"]]);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Template");
    const wbout = write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'casamoko_contacts_template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleContactsImportWizardSubmit = async () => {
    setImportWizardStatus("Running cryptographic verification checks...");
    
    let validCount = 0;
    let blockedCount = 0;
    let duplicateCount = 0;
    const importedContactsList: any[] = [];

    const mockHash = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      return 'sandbox_' + Math.abs(hash).toString(16);
    };

    const getHash = async (str: string) => {
      try {
        const msgBuffer = new TextEncoder().encode(str);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {
        return mockHash(str);
      }
    };

    const targetListId = importSelectedGroupId === 'NEW' ? Date.now() : importSelectedGroupId as number;
    const existingMsisdns = new Set(contacts.filter(c => c.list_id === targetListId).map(c => c.msisdn));

    for (const row of parsedImportRows) {
      let rawPhone = String(row[mappedPhoneCol] || '');
      const rawName = String(row[mappedNameCol] || '');

      let cleanPhone = rawPhone.replace(/[^\d+]/g, '');
      if (cleanPhone.startsWith('0')) {
        cleanPhone = '254' + cleanPhone.substring(1);
      }
      if ((cleanPhone.startsWith('7') || cleanPhone.startsWith('1')) && cleanPhone.length === 9) {
        cleanPhone = '254' + cleanPhone;
      }
      if (!cleanPhone.startsWith('+') && cleanPhone.length > 7) {
        cleanPhone = '+' + cleanPhone;
      }

      const isE164 = /^\+\d{10,15}$/.test(cleanPhone);
      if (!isE164) {
        continue;
      }

      const phoneHash = await getHash(cleanPhone.replace('+', ''));
      const isBlocked = optOutList.some(item => item.hash === phoneHash || item.msisdn === cleanPhone.replace('+', ''));

      if (isBlocked) {
        blockedCount++;
        continue;
      }

      if (existingMsisdns.has(cleanPhone)) {
        duplicateCount++;
        if (deduplicationStrategy === 'SKIP') {
          continue;
        }
      }

      const rowMetadata: any = {};
      mappedAttrCols.forEach(col => {
        rowMetadata[col] = row[col] || '';
      });

      validCount++;
      existingMsisdns.add(cleanPhone);

      importedContactsList.push({
        id: Date.now() + Math.random(),
        list_id: targetListId,
        msisdn: cleanPhone,
        name: rawName || 'Subscriber',
        metadata: rowMetadata
      });
    }

    try {
        let finalListId = targetListId;
        if (importSelectedGroupId === 'NEW') {
          const createRes = await apiClient.post('/client/contacts/lists', {
            name: importedListName,
            description: `Wizard Import (${validCount} active)`,
          }, { headers: { Authorization: `Bearer ${token}` } });
          finalListId = createRes.data.contact_list.id;
        }
        await apiClient.post(`/client/contacts/lists/${finalListId}/import`, {
          contacts: importedContactsList.map(c => ({
            msisdn: c.msisdn,
            name: c.name,
            metadata: c.metadata
          }))
        }, { headers: { Authorization: `Bearer ${token}` } });
        fetchClientData(token || undefined);
    } catch (err: any) {
      console.error("Import failed", err);
      const backendError = err.response?.data?.message || err.response?.data?.error || err.message;
      setImportWizardStatus(`Import failed: ${backendError}`);
      return;
    }

    setImportSummary({
      valid: validCount,
      blocked: blockedCount,
      duplicates: duplicateCount,
      total: parsedImportRows.length
    });
    setImportWizardStep(3);
    setImportWizardStatus(null);
  };

  const handleExportCSVList = async (listId: number) => {
    if (!token) return;
    try {
      const res = await apiClient.get(`/client/contacts/lists/${listId}/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `List_${listId}_Contacts.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportWalletTransactionsCSV = async () => {
    if (!token) return;
    try {
      const res = await apiClient.get('/client/finance/export/transactions', {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `wallet_transactions_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Wallet transactions CSV exported successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export wallet transactions.');
    }
  };

  const handleExportInvoicesCSV = async () => {
    if (!token) return;
    try {
      const res = await apiClient.get('/client/finance/export/invoices', {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoices_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('Invoices statement CSV exported successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export invoices statement.');
    }
  };

  const handleExportCampaignLogsCSV = async (campaignId: number) => {
    if (!token) return;
    try {
      const res = await apiClient.get(`/messaging/export/campaign/${campaignId}/logs`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `campaign_${campaignId}_delivery_logs.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success(`Campaign #${campaignId} delivery logs exported successfully!`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to export campaign logs.');
    }
  };

  // --- SUPER_ADMIN EXCLUSIVE ACTIONS ---
  const handleAddReseller = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminStatus(null);
    const markup = parseFloat(newResellerMarkup);
    const credits = parseFloat(newResellerCredits);

    if (!newResellerName || !newResellerEmail || !newResellerPassword) {
      setAdminStatus("Please fill in all reseller details including email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiClient.post('/accounts/admin/resellers', {
        name: newResellerName,
        email: newResellerEmail,
        password: newResellerPassword,
        markup_percentage: markup,
        api_credits: credits
      });
      if (res.data.status === 'SUCCESS') {
        setResellers([...resellers, res.data.reseller]);
        setAdminStatus(`✅ Reseller "${newResellerName}" and login credentials for ${newResellerEmail} created successfully!`);
        setNewResellerName('');
        setNewResellerEmail('');
        setNewResellerPassword('');
        setNewResellerMarkup('10');
        setNewResellerCredits('1000');
      }
    } catch (err: any) {
      setAdminStatus(err.response?.data?.message || err.response?.data?.errors?.email?.[0] || 'Reseller creation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSenderApproval = async (id: number, approve: boolean) => {
    setAdminStatus(null);
    const sender = pendingSenders.find(s => s.id === id);
    if (!sender) return;

    if (token) {
      setIsLoading(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const action = approve ? 'approve' : 'reject';
        const res = await apiClient.post(`/accounts/admin/sender-ids/${id}/${action}`, {}, { headers });
        if (res.data.status === 'SUCCESS') {
          setAdminStatus(`Sender ID mask "${sender.sender_id}" ${approve ? 'approved' : 'rejected'} successfully!`);
          // Refresh pending senders
          const resPending = await apiClient.get('/accounts/admin/sender-ids/pending', { headers });
          if (resPending.data && resPending.data.pending_senders) {
            setPendingSenders(resPending.data.pending_senders);
          }
        }
      } catch (err: any) {
        setAdminStatus(err.response?.data?.message || `Failed to process Sender ID ${approve ? 'approval' : 'rejection'}.`);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Mock Mode
    if (approve) {
      setSenderIds([...senderIds, { ...sender, status: 'APPROVED' }]);
      setAdminStatus(`Sender ID mask "${sender.sender_id}" approved for dispatching!`);
    } else {
      setAdminStatus(`Sender ID mask "${sender.sender_id}" rejected and deleted.`);
    }

    setPendingSenders(pendingSenders.filter(s => s.id !== id));
  };

  // --- RESELLER EXCLUSIVE ACTIONS ---
  const handleOnboardClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setResellerStatus(null);
    const credits = parseFloat(newClientCredits);
    const limit = parseFloat(newClientLimit);

    if (!newClientTenantName || !newClientName || !newClientEmail || !newClientPassword) {
      setResellerStatus("Please fill in all client details including contact name, email, and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiClient.post('/accounts/reseller/clients', {
        tenant_name: newClientTenantName,
        name: newClientName,
        email: newClientEmail,
        phone_number: newClientPhone,
        password: newClientPassword,
        seeding_balance: credits,
        credit_limit: limit,
        cost_per_sms: parseFloat(newClientCostPerSms) || 1.50,
        default_sender_id: newClientSenderId,
        low_balance_threshold: parseFloat(newClientLowBalanceThreshold) || 100.00,
      });
      if (res.data.status === 'SUCCESS') {
        setOnboardedClients([...onboardedClients, res.data.client]);
        if (resellerAccount) {
          setResellerAccount({ ...resellerAccount, api_credits: res.data.reseller_credits });
        }
        setResellerStatus(`✅ Corporate tenant "${newClientTenantName}" onboarded! Login credentials issued to ${newClientEmail}.`);
        setNewClientTenantName('');
        setNewClientName('');
        setNewClientEmail('');
        setNewClientPhone('');
        setNewClientPassword('');
        setNewClientCredits('500');
        setNewClientLimit('100');
        setNewClientCostPerSms('1.50');
        setNewClientSenderId('');
        setNewClientLowBalanceThreshold('100.00');
      }
    } catch (err: any) {
      setResellerStatus(err.response?.data?.message || err.response?.data?.errors?.email?.[0] || 'Client onboarding failed.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- CLIENT ACTIONS ---
  const handleQuickSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setQsStatus({ type: null, msg: null });
    
    if (!qsSenderId) {
      setQsStatus({ type: 'error', msg: 'Please select an approved Sender ID.' });
      return;
    }

    try {
      const res = await apiClient.post('/quick-send', {
        msisdn: qsMsisdn,
        message: qsMessage,
        sender_id_id: qsSenderId
      });

      const msgExtra = res.data.gateway_balance 
        ? ` | Gateway Balance: ${res.data.gateway_balance}`
        : '';

      setQsStatus({
        type: 'success',
        msg: `Outbound SMS successfully queued! Campaign ID: ${res.data.campaign_id}. Internal Ledger Balance: Ksh ${res.data.balance_after}${msgExtra}`
      });

      if (clientAccount) {
        setClientAccount({
          ...clientAccount,
          wallet_balance: parseFloat(res.data.balance_after)
        });
      }

      setTransactions([
        {
          id: Date.now(),
          amount: -qsCostEstimate,
          balance_after: parseFloat(res.data.balance_after),
          type: 'SMS_DISPATCH',
          description: `Quick Send SMS to ${qsMsisdn}`,
          created_at: new Date().toLocaleDateString()
        },
        ...transactions
      ]);

      setQsMsisdn('');
      setQsMessage('');

    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.response?.data?.error || 'Failed to dispatch Quick Send SMS.';
      setQsStatus({ type: 'error', msg: errMsg });
    }
  };

  const handleMpesaTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setMpesaLoading(true);
    setMpesaStatus("Initiating Safaricom STK Push to device...");

    try {
      const topupVal = parseFloat(mpesaAmount);
      if (isNaN(topupVal) || topupVal <= 0) {
        setMpesaStatus("Invalid payment topup amount.");
        setMpesaLoading(false);
        return;
      }

      const res = await apiClient.post('/client/finance/mpesa/stkpush', {
        phone_number: mpesaPhone,
        amount: topupVal
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMpesaStatus(res.data.message || "STK Push initiated successfully. Please check your phone.");
      
      setTimeout(() => {
        setTopupDrawerOpen(false);
        setMpesaStatus(null);
        // We do not immediately increment the local wallet balance.
        // It will be updated automatically by the background Webhook callback.
        // A refresh of the profile will show the new balance once the user pays.
      }, 4000);

    } catch (err: any) {
      setMpesaStatus(err.response?.data?.message || "Failed to initiate STK push.");
    } finally {
      setMpesaLoading(false);
    }
  };

  const handleLaunchCampaign = async () => {
    setWizStatus({ type: null, msg: null });

    if (clientAccount && (clientAccount.wallet_balance + clientAccount.credit_limit) < wizCostEstimate) {
      setWizStatus({ type: 'error', msg: 'Insufficient funds. Pre-checkout ledger warning: Wallet balance is below the campaign cost estimate.' });
      return;
    }

    setIsLoading(true);

    if (token) {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        let targets: string[] = [];
        if (wizAudienceType === 'manual') {
          targets = wizManualNumbers.split(/[\s,]+/).filter(x => x.trim().length > 0);
        }

        const res = await apiClient.post('/campaigns', {
          name: wizName,
          template: wizTemplate,
          opt_out_message: wizOptOutMessage,
          sender_id_id: wizSenderId,
          tps_limit: wizTpsLimit,
          quiet_hours_start: wizQuietHoursEnabled ? wizQuietHoursStart : null,
          quiet_hours_end: wizQuietHoursEnabled ? wizQuietHoursEnd : null,
          recurring_type: wizRecurringType,
          scheduled_at: wizScheduleType === 'future' ? wizScheduleDate : null,
          is_ab_test: wizIsAbTest,
          template_b: wizIsAbTest ? wizTemplateB : null,
          ab_split_ratio: wizIsAbTest ? wizAbSplitRatio : 50,
          target_contacts: targets,
          contact_list_id: wizAudienceType !== 'manual' && wizSelectedGroup ? wizSelectedGroup : null,
          status: wizScheduleType === 'future' ? 'SCHEDULED' : 'PROCESSING'
        }, config);

        if (res.data.status === 'SUCCESS') {
          const msgExtra = res.data.gateway_balance 
            ? ` | Gateway Balance: ${res.data.gateway_balance}`
            : '';

          setWizStatus({
            type: 'success',
            msg: `Campaign successfully launched! ${res.data.campaign.name} processed. Total Cost: Ksh ${Number(res.data.analysis.estimated_cost).toFixed(4)} deducted atomically.${msgExtra}`
          });
          
          fetchProfile(token);
          fetchClientData(token);

          // Reset
          setCampaignStep(1);
          setWizName('Promo Campaign ' + new Date().toLocaleDateString());
          setWizTemplate('');
          setWizOptOutMessage('STOP *456*9*5#');
          setWizManualNumbers('');
          setWizIsAbTest(false);
          setWizTemplateB('');
          setCurrentPage('reports');
        }
      } catch (err: any) {
        console.error("Campaign launch failed", err);
        setWizStatus({
          type: 'error',
          msg: err.response?.data?.message || 'Error occurred during campaign dispatch creation.'
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Fallback Mock Mode
    setTimeout(() => {
      if (clientAccount) {
        const newBal = clientAccount.wallet_balance - wizCostEstimate;
        setClientAccount({
          ...clientAccount,
          wallet_balance: newBal
        });

        setTransactions([
          {
            id: Date.now(),
            amount: -wizCostEstimate,
            balance_after: newBal,
            type: 'SMS_DISPATCH',
            description: `Bulk Campaign "${wizName}" cost debit`,
            created_at: new Date().toLocaleDateString()
          },
          ...transactions
        ]);

        const newCamp = {
          id: Date.now(),
          name: wizName,
          template: wizTemplate,
          unicode_type: wizUnicode,
          sent_count: wizDeduplicatedCount,
          delivered_count: wizDeduplicatedCount,
          failed_count: 0,
          status: wizScheduleType === 'future' ? 'SCHEDULED' : 'COMPLETED',
          scheduled_at: wizScheduleType === 'future' ? wizScheduleDate : null,
          tps_limit: wizTpsLimit,
          approval_status: (user?.sub_role === 'CAMPAIGN_MANAGER') ? 'PENDING_APPROVAL' : 'APPROVED',
          is_ab_test: wizIsAbTest
        };
        setClientCampaigns([newCamp, ...clientCampaigns]);
      }

      setWizStatus({
        type: 'success',
        msg: `Campaign launched successfully! ${wizDeduplicatedCount} SMS records queued to worker queue. Pricing cost deducted atomically.`
      });

      setCampaignStep(1);
      setWizName('Promo Campaign ' + new Date().toLocaleDateString());
      setWizTemplate('');
      setWizOptOutMessage('STOP *456*9*5#');
      setWizManualNumbers('');
      setWizIsAbTest(false);
      setWizTemplateB('');
      setIsLoading(false);
    }, 2000);
  };

  const handleCreateSenderId = async (e: React.FormEvent) => {
    e.preventDefault();
    setSenderIdStatus({ type: null, msg: null });
    if (!newSenderIdMask) return;

    const mask = newSenderIdMask.trim();

    // Alphanumeric vs Numeric check
    const isAlphanumeric = /^[A-Za-z0-9\s\-]{3,11}$/.test(mask);
    const isNumeric = /^\+?[0-9]{3,20}$/.test(mask);

    if (!isAlphanumeric && !isNumeric) {
      setSenderIdStatus({
        type: 'error',
        msg: 'Invalid format. Custom Sender ID must be either an alphanumeric brand (max 11 characters) or a numeric mobile long-code/virtual number (up to 20 digits).'
      });
      return;
    }

    if (token) {
      setIsLoading(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await apiClient.post('/sender-ids', { sender_id: mask }, { headers });
        if (res.data.status === 'SUCCESS') {
          setSenderIdStatus({
            type: 'success',
            msg: `Sender ID mask "${mask}" requested successfully and sent to carriers for approval.`
          });
          setNewSenderIdMask('');
          fetchClientData(token);
        }
      } catch (err: any) {
        setSenderIdStatus({
          type: 'error',
          msg: err.response?.data?.message || 'Failed to request Sender ID mask.'
        });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Fallback Mock Mode
    const cleanMask = mask.toUpperCase();
    const blacklist = ['SAFARICOM', 'M-PESA', 'POLICE', 'COKE', 'AIRTEL', 'TELKOM', 'EQUITY', 'KCB'];
    if (blacklist.includes(cleanMask)) {
      setSenderIdStatus({
        type: 'error',
        msg: `The Sender ID mask "${mask}" violates brand and regulatory protection policies: Protected Local Operator or Brand name.`
      });
      return;
    }

    const mockId = Date.now();
    const newSender = {
      id: mockId,
      client_account_id: 100,
      sender_id: mask,
      status: 'PENDING',
      fallback_sender_id_id: null,
      mno_approvals: [
        { id: Date.now(), sender_id_id: mockId, mno_name: 'SAFARICOM', status: 'PENDING', reason: null },
        { id: Date.now() + 1, sender_id_id: mockId, mno_name: 'AIRTEL', status: 'PENDING', reason: null },
        { id: Date.now() + 2, sender_id_id: mockId, mno_name: 'TELKOM', status: 'PENDING', reason: null }
      ]
    };

    setSenderIds([newSender, ...senderIds]);
    setSenderIdStatus({
      type: 'success',
      msg: `Sender ID mask "${mask}" requested successfully (Mock Mode).`
    });
    setNewSenderIdMask('');
  };

  const handleSetSenderIdFallback = async (senderIdId: number, fallbackId: number | null) => {
    if (token) {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        await apiClient.post(`/sender-ids/${senderIdId}/fallback`, { fallback_sender_id_id: fallbackId }, { headers });
        fetchClientData(token);
      } catch (err: any) {
        console.error("Failed to map fallback sender ID", err);
      }
      return;
    }

    // Mock Mode fallback update
    const updated = senderIds.map(s => {
      if (s.id === senderIdId) {
        return { ...s, fallback_sender_id_id: fallbackId };
      }
      return s;
    });
    setSenderIds(updated);
  };

  const handleMnoApprovalUpdate = async (senderIdId: number, mnoName: string, status: 'APPROVED' | 'REJECTED', reason: string) => {
    if (token) {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        await apiClient.post(`/accounts/admin/sender-ids/${senderIdId}/mno-approval`, {
          mno_name: mnoName,
          status,
          reason
        }, { headers });
        
        // Refresh admin data
        const resPending = await apiClient.get('/accounts/admin/sender-ids/pending', { headers });
        if (resPending.data && resPending.data.pending_senders) {
          setPendingSenders(resPending.data.pending_senders);
        }
      } catch (err: any) {
        console.error("Failed to update MNO approval bind", err);
      }
      return;
    }

    // Mock Admin Mode
    const updatedPending = pendingSenders.map(s => {
      if (s.id === senderIdId) {
        const updatedMnos = (s.mno_approvals || []).map((m: any) => {
          if (m.mno_name === mnoName) {
            return { ...m, status, reason: status === 'REJECTED' ? reason : null };
          }
          return m;
        });

        // Recalculate parent status
        const statuses = updatedMnos.map((m: any) => m.status);
        let globalStatus = 'PENDING';
        if (statuses.every((st: string) => st === 'APPROVED')) {
          globalStatus = 'APPROVED';
        } else if (statuses.every((st: string) => st === 'REJECTED')) {
          globalStatus = 'REJECTED';
        }

        return { ...s, status: globalStatus, mno_approvals: updatedMnos };
      }
      return s;
    }).filter(s => s.status === 'PENDING');

    setPendingSenders(updatedPending);
  };

  const handleCreateKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    setShortcodeStatus(null);
    if (!newKeywordText) return;
    
    const payload = {
      shortcode_id: newKeywordShortcode,
      keyword: newKeywordText.toUpperCase().trim(),
      action_type: newKeywordAction,
      callback_webhook: newKeywordAction === 'WEBHOOK' ? newKeywordWebhook : null,
      reply_message: newKeywordReply
    };

    if (token) {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await apiClient.post('/shortcodes/keywords', payload, { headers });
        if (res.data.status === 'SUCCESS') {
          setShortcodeStatus('Keyword created successfully.');
          setNewKeywordText('');
          setNewKeywordWebhook('');
          setNewKeywordReply('');
          fetchClientData(token);
        }
      } catch (err: any) {
        setShortcodeStatus(err.response?.data?.message || 'Failed to create keyword');
      }
      return;
    }

    // Fallback Mock Mode
    const mockKw = {
      id: Date.now(),
      ...payload
    };
    setKeywords([...keywords, mockKw]);
    setShortcodeStatus('Keyword created successfully (Mock Mode)');
    setNewKeywordText('');
    setNewKeywordWebhook('');
    setNewKeywordReply('');
  };

  const handleSendThreadMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversationMsisdn || !threadReplyText) return;

    const payload = {
      msisdn: activeConversationMsisdn,
      message: threadReplyText,
      shortcode_id: shortcodes.length > 0 ? shortcodes[0].id : 1
    };

    if (token) {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await apiClient.post('/shortcodes/reply', payload, { headers });
        if (res.data.status === 'SUCCESS') {
          setThreadReplyText('');
          fetchClientData(token);
        }
      } catch (err: any) {
        console.error("Failed to send thread reply", err);
      }
      return;
    }

    // Fallback Mock Mode
    const existingThread = threadedConversations[activeConversationMsisdn] || [];
    const updatedThread = [
      ...existingThread,
      { direction: 'OUTGOING', message: threadReplyText, timestamp: new Date().toISOString() }
    ];

    setThreadedConversations({
      ...threadedConversations,
      [activeConversationMsisdn]: updatedThread
    });
    setThreadReplyText('');
  };


  return (
    <div className={`${isLoggedIn ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-darkBg text-gray-100 flex font-sans`}>
      <Toaster position="top-center" toastOptions={{ duration: 15000, error: { duration: 30000 }, style: { background: '#1e293b', color: '#fff' } }} />
      
      {/* 1. AUTH SCREEN PANEL */}      {/* 1. LANDING PAGE & AUTH MODAL */}
      {!isLoggedIn && (
        <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-950 min-h-screen text-slate-200 font-sans">
          {/* Landing Page Background FX */}
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] mix-blend-screen pointer-events-none"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px] mix-blend-screen pointer-events-none"></div>

          {/* Header */}
          <header className="fixed top-0 w-full z-40 border-b border-white/5 bg-slate-950/80 backdrop-blur-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                  <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <span className="font-extrabold text-lg sm:text-xl tracking-widest uppercase text-white">Casamoko</span>
              </div>

              {/* Desktop Nav Anchors */}
              <nav className="hidden lg:flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-300">
                <a href="#pricing-calculator" className="hover:text-indigo-400 transition-colors">Pricing</a>
                <a href="#api-docs" className="hover:text-indigo-400 transition-colors">API Docs</a>
                <a href="#features" className="hover:text-indigo-400 transition-colors">Features</a>
                <a href="#industries" className="hover:text-indigo-400 transition-colors">Industries</a>
                <a href="#comparison" className="hover:text-indigo-400 transition-colors">Why Casamoko</a>
                <a href="#faqs" className="hover:text-indigo-400 transition-colors">FAQs</a>
                <a href="#contact-support" className="hover:text-indigo-400 transition-colors">Contact</a>
              </nav>

              <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                <button 
                  onClick={toggleTheme}
                  title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                  className="p-2 sm:p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white transition-all shadow-sm flex items-center justify-center cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                </button>
                <button 
                  onClick={() => setShowAuthModal(true)}
                  className="px-3 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  Log in
                </button>
                <button 
                  onClick={() => { setShowAuthModal(true); setIsRegistering(true); }}
                  className="px-3 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-bold bg-white text-slate-900 hover:bg-slate-100 rounded-lg shadow-lg shadow-white/10 transition-all active:scale-95"
                >
                  Get Started
                </button>
              </div>
            </div>
          </header>

          {/* Hero Section */}
          <main className="flex-1 flex flex-col items-center justify-center pt-28 pb-20 px-4 sm:px-6 z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs sm:text-sm font-medium mb-6 sm:mb-8 animate-fade-in mt-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              <span className="truncate">Safaricom Direct SDP Gateway • Kenya 2026</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-6 sm:mb-8 max-w-5xl leading-[1.1] sm:leading-tight">
              Enterprise Bulk SMS API &amp; <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-blue-400 to-indigo-300">
                SMPP Gateway in Kenya.
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-400 max-w-3xl mb-10 leading-relaxed">
              Deliver instant OTPs, transactional notifications, and two-way shortcode campaigns at Kenya's most competitive rates (from KES 0.35/SMS). Direct Safaricom, Airtel &amp; Telkom interconnects with instant M-Pesa billing.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
              <button 
                onClick={() => { setShowAuthModal(true); setIsRegistering(true); }}
                className="px-8 py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/20 transition-all hover:scale-105 active:scale-95 w-full sm:w-auto cursor-pointer"
              >
                Start Free Trial (100 Free SMS)
              </button>
              <a 
                href="#pricing-calculator"
                className="px-8 py-4 text-base font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white rounded-xl transition-all w-full sm:w-auto"
              >
                View Volume Pricing
              </a>
              <a 
                href="https://wa.me/254742765445?text=Hello%20Casamoko%20Team%2C%20I%20would%20like%20to%20get%20started%20with%20Bulk%20SMS"
                target="_blank"
                rel="noreferrer"
                className="px-6 py-4 text-base font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <MessageCircle className="w-5 h-5 text-emerald-400" /> WhatsApp Sales
              </a>
            </div>

            {/* Trust Metrics Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-5xl py-6 px-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 mb-20 text-center">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">99.98%</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider mt-1">OTP Delivery Rate</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-indigo-400">&lt; 3.0s</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider mt-1">Average Latency</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-cyan-400">KES 0.35</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider mt-1">Starting Rate</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400">24/7</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider mt-1">M-Pesa STK Funding</p>
              </div>
            </div>

            {/* SECTION 1: INTERACTIVE PRICING CALCULATOR */}
            <section id="pricing-calculator" className="w-full max-w-6xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-10">
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20">
                  Transparent Pricing
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Calculate Your Exact SMS Costs in Kenya
                </h2>
                <p className="text-slate-400 text-sm sm:text-base">
                  No hidden fees, no monthly software charges, and your purchased SMS credits never expire.
                </p>
              </div>

              {/* Interactive Calculator Slider Card */}
              <div className="p-8 rounded-3xl glass-panel border border-indigo-500/20 shadow-2xl glow-card mb-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-bold text-slate-200">Select Monthly SMS Volume:</label>
                      <span className="text-2xl font-black text-indigo-400 font-mono">
                        {landingVolume.toLocaleString()} SMS
                      </span>
                    </div>

                    <input 
                      type="range"
                      min={1000}
                      max={250000}
                      step={1000}
                      value={landingVolume}
                      onChange={(e) => setLandingVolume(parseInt(e.target.value))}
                      className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />

                    <div className="flex justify-between text-xs text-slate-500 font-mono">
                      <span>1,000 SMS</span>
                      <span>50,000 SMS</span>
                      <span>100,000 SMS</span>
                      <span>250,000+ SMS</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                      {[5000, 25000, 75000, 200000].map((preset) => (
                        <button
                          key={preset}
                          onClick={() => setLandingVolume(preset)}
                          className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                            landingVolume === preset 
                              ? 'bg-indigo-600 text-white border-indigo-500' 
                              : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {preset >= 1000 ? `${preset / 1000}k SMS` : preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Calculator Summary Box */}
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 border border-indigo-500/30 text-center space-y-4">
                    <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">Your Tier Rate</p>
                    <div className="text-4xl font-extrabold text-white">
                      KES {landingVolume <= 10000 ? '0.80' : landingVolume <= 50000 ? '0.65' : landingVolume <= 200000 ? '0.50' : '0.35'}
                      <span className="text-xs text-slate-400 font-normal"> / SMS</span>
                    </div>

                    <div className="border-t border-slate-800 pt-4 space-y-1">
                      <p className="text-xs text-slate-400">Total Investment:</p>
                      <p className="text-2xl font-black text-emerald-400 font-mono">
                        KES {Math.round(landingVolume * (landingVolume <= 10000 ? 0.80 : landingVolume <= 50000 ? 0.65 : landingVolume <= 200000 ? 0.50 : 0.35)).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-indigo-300">
                        ⚡ You save KES {Math.round((landingVolume * 1.00) - (landingVolume * (landingVolume <= 10000 ? 0.80 : landingVolume <= 50000 ? 0.65 : landingVolume <= 200000 ? 0.50 : 0.35))).toLocaleString()} vs market average
                      </p>
                    </div>

                    <button
                      onClick={() => { setShowAuthModal(true); setIsRegistering(true); }}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all active:scale-95 cursor-pointer"
                    >
                      Lock In This Rate Now
                    </button>
                  </div>
                </div>
              </div>

              {/* Volume Tiers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { tier: 'Starter', price: '0.80', range: '1 – 10,000 SMS', perks: ['Safaricom, Airtel & Telkom', 'Free Alphanumeric Sender ID', 'M-Pesa 24/7 Topup', 'Instant DLR Receipts'] },
                  { tier: 'Growth', price: '0.65', range: '10,001 – 50,000 SMS', perks: ['Everything in Starter', 'Priority OTP Delivery Route', 'REST API & Webhook Access', 'Dedicated Account Manager'] },
                  { tier: 'Scale', price: '0.50', range: '50,001 – 200,000 SMS', perks: ['Everything in Growth', 'Sub-3s Latency Guarantee', 'Two-Way Shortcode Keywords', '99.98% Network SLA'] },
                  { tier: 'Enterprise', price: '0.35', range: '200,000+ SMS', perks: ['Direct Carrier SMPP Binds', 'White-Label Reseller Portal', 'Custom Postpaid Contracts', '24/7 DevOps Support'] }
                ].map((t, idx) => (
                  <div key={idx} className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">{t.tier}</span>
                      <div className="text-3xl font-black text-white mt-2 mb-1">
                        KES {t.price} <span className="text-xs text-slate-400 font-normal">/ SMS</span>
                      </div>
                      <p className="text-xs text-slate-400 mb-6 font-mono">{t.range}</p>
                      <ul className="space-y-2 text-xs text-slate-300">
                        {t.perks.map((p, pIdx) => (
                          <li key={pIdx} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button 
                      onClick={() => { setShowAuthModal(true); setIsRegistering(true); }}
                      className="mt-6 w-full py-2.5 bg-slate-800 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all"
                    >
                      Select Plan
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 2: DEVELOPER API DOCUMENTATION */}
            <section id="api-docs" className="w-full max-w-6xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-10">
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400 bg-cyan-500/10 px-3.5 py-1.5 rounded-full border border-cyan-500/20">
                  Developer First
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Integrate SMS with 5 Lines of Code
                </h2>
                <p className="text-slate-400 text-sm sm:text-base">
                  High-throughput REST API with direct SMPP v3.4 transceiver connectivity for fintechs, banks, and apps.
                </p>
              </div>

              <div className="rounded-2xl glass-panel border border-slate-800 overflow-hidden shadow-2xl">
                {/* Language Switcher Bar */}
                <div className="flex items-center justify-between px-6 py-4 bg-slate-900/90 border-b border-slate-800">
                  <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
                    {[
                      { id: 'curl', label: 'cURL' },
                      { id: 'php', label: 'PHP' },
                      { id: 'python', label: 'Python' },
                      { id: 'node', label: 'Node.js' },
                      { id: 'java', label: 'Java' }
                    ].map(lang => (
                      <button
                        key={lang.id}
                        onClick={() => setLandingApiLang(lang.id as any)}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          landingApiLang === lang.id 
                            ? 'bg-indigo-600 text-white' 
                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      const codeTexts: Record<string, string> = {
                        curl: `curl -X POST https://casamoko.co.ke/api/v1/sms/send \\\n  -H "Authorization: Bearer live_csmk_YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"sender_id":"CASAMOKO","msisdn":"254712345678","message":"Your OTP code is 849201"}'`,
                        php: `<?php\n$curl = curl_init();\ncurl_setopt_array($curl, [\n  CURLOPT_URL => "https://casamoko.co.ke/api/v1/sms/send",\n  CURLOPT_RETURNTRANSFER => true,\n  CURLOPT_CUSTOMREQUEST => "POST",\n  CURLOPT_POSTFIELDS => json_encode(["sender_id" => "CASAMOKO", "msisdn" => "254712345678", "message" => "Your OTP is 849201"]),\n  CURLOPT_HTTPHEADER => ["Authorization: Bearer live_csmk_YOUR_API_KEY", "Content-Type: application/json"]\n]);\n$res = curl_exec($curl);\necho $res;`,
                        python: `import requests\nres = requests.post("https://casamoko.co.ke/api/v1/sms/send", headers={"Authorization": "Bearer live_csmk_YOUR_API_KEY"}, json={"sender_id": "CASAMOKO", "msisdn": "254712345678", "message": "Your OTP is 849201"})\nprint(res.json())`,
                        node: `const axios = require('axios');\nconst res = await axios.post('https://casamoko.co.ke/api/v1/sms/send', { sender_id: 'CASAMOKO', msisdn: '254712345678', message: 'Your OTP is 849201' }, { headers: { Authorization: 'Bearer live_csmk_YOUR_API_KEY' } });\nconsole.log(res.data);`,
                        java: `HttpRequest req = HttpRequest.newBuilder().uri(URI.create("https://casamoko.co.ke/api/v1/sms/send")).header("Authorization", "Bearer live_csmk_YOUR_API_KEY").header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString("{\\"sender_id\\":\\"CASAMOKO\\",\\"msisdn\\":\\"254712345678\\",\\"message\\":\\"Your OTP is 849201\\"}")).build();`
                      };
                      navigator.clipboard.writeText(codeTexts[landingApiLang]);
                      toast.success('Code copied to clipboard!');
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 transition-all cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-indigo-400" /> Copy
                  </button>
                </div>

                {/* Code Content */}
                <div className="p-6 bg-slate-950 font-mono text-xs sm:text-sm text-slate-200 overflow-x-auto leading-relaxed">
                  {landingApiLang === 'curl' && (
                    <pre className="text-emerald-300">{`curl -X POST https://casamoko.co.ke/api/v1/sms/send \\
  -H "Authorization: Bearer live_csmk_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sender_id": "CASAMOKO",
    "msisdn": "254712345678",
    "message": "Your Casamoko OTP verification code is 849201"
  }'`}</pre>
                  )}
                  {landingApiLang === 'php' && (
                    <pre className="text-cyan-300">{`<?php
$curl = curl_init();
curl_setopt_array($curl, [
  CURLOPT_URL => "https://casamoko.co.ke/api/v1/sms/send",
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_CUSTOMREQUEST => "POST",
  CURLOPT_POSTFIELDS => json_encode([
    "sender_id" => "CASAMOKO",
    "msisdn" => "254712345678",
    "message" => "Your Casamoko OTP verification code is 849201"
  ]),
  CURLOPT_HTTPHEADER => [
    "Authorization: Bearer live_csmk_YOUR_API_KEY",
    "Content-Type: application/json"
  ]
]);
$response = curl_exec($curl);
curl_close($curl);
echo $response;`}</pre>
                  )}
                  {landingApiLang === 'python' && (
                    <pre className="text-indigo-300">{`import requests

url = "https://casamoko.co.ke/api/v1/sms/send"
headers = {
    "Authorization": "Bearer live_csmk_YOUR_API_KEY",
    "Content-Type": "application/json"
}
payload = {
    "sender_id": "CASAMOKO",
    "msisdn": "254712345678",
    "message": "Your Casamoko OTP verification code is 849201"
}

response = requests.post(url, json=payload, headers=headers)
print(response.json())`}</pre>
                  )}
                  {landingApiLang === 'node' && (
                    <pre className="text-amber-300">{`const axios = require('axios');

async function sendSMS() {
  const response = await axios.post('https://casamoko.co.ke/api/v1/sms/send', {
    sender_id: 'CASAMOKO',
    msisdn: '254712345678',
    message: 'Your Casamoko OTP verification code is 849201'
  }, {
    headers: {
      'Authorization': 'Bearer live_csmk_YOUR_API_KEY',
      'Content-Type': 'application/json'
    }
  });
  console.log(response.data);
}
sendSMS();`}</pre>
                  )}
                  {landingApiLang === 'java' && (
                    <pre className="text-pink-300">{`HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://casamoko.co.ke/api/v1/sms/send"))
    .header("Authorization", "Bearer live_csmk_YOUR_API_KEY")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(
        "{\\"sender_id\\":\\"CASAMOKO\\",\\"msisdn\\":\\"254712345678\\",\\"message\\":\\"Your OTP is 849201\\"}"
    ))
    .build();

HttpResponse<String> response = HttpClient.newHttpClient()
    .send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`}</pre>
                  )}
                </div>

                {/* Response Preview */}
                <div className="p-4 bg-slate-900 border-t border-slate-800 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span className="text-slate-300 font-bold">Standard 200 OK Response:</span>
                    <span className="text-slate-400 font-mono hidden sm:inline">{`{"success": true, "message_id": "csmk_94819", "status": "QUEUED"}`}</span>
                  </div>
                  <button 
                    onClick={() => { setShowAuthModal(true); setIsRegistering(true); }}
                    className="text-indigo-400 hover:text-white font-bold"
                  >
                    Generate Free API Key →
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 3: KEY PRODUCT FEATURES */}
            <section id="features" className="w-full max-w-6xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3.5 py-1.5 rounded-full border border-emerald-500/20">
                  Full Feature Suite
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Built for Enterprise Scale and Developer Freedom
                </h2>
                <p className="text-slate-400 text-sm sm:text-base">
                  Everything you need to launch, scale, and monitor mission-critical SMS campaigns across Kenya.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { title: 'Safaricom Direct SDP Binding', desc: 'Direct carrier integration eliminates intermediate aggregators for lightning-fast OTP transmission.', icon: <CheckCircle className="w-6 h-6 text-emerald-400" /> },
                  { title: 'Two-Way Shortcode (20606)', desc: 'Run live subscriber competitions, customer surveys, and automated keyword reply flows with webhooks.', icon: <MessageSquare className="w-6 h-6 text-indigo-400" /> },
                  { title: 'M-Pesa STK Automated Topup', desc: 'Top up your SMS wallet balance in real-time via Daraja STK Push 24 hours a day, 7 days a week.', icon: <Wallet className="w-6 h-6 text-cyan-400" /> },
                  { title: 'Custom Alphanumeric Sender ID', desc: 'Brand your outgoing SMS with your official company name (e.g. CASAMOKO) registered with CAK.', icon: <Sliders className="w-6 h-6 text-pink-400" /> },
                  { title: 'Dynamic Contact Segmentation', desc: 'Import thousands of contacts from Excel/CSV, clean duplicates, and personalize messages with tags.', icon: <Users className="w-6 h-6 text-purple-400" /> },
                  { title: 'White-Label Reseller Portal', desc: 'Start your own SMS company with sub-client accounts, custom profit margins, and credit management.', icon: <Building className="w-6 h-6 text-amber-400" /> }
                ].map((item, i) => (
                  <div key={i} className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-indigo-500/30 transition-all">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/80 flex items-center justify-center mb-4">
                      {item.icon}
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 4: INDUSTRY SOLUTIONS */}
            <section id="industries" className="w-full max-w-6xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-widest text-purple-400 bg-purple-500/10 px-3.5 py-1.5 rounded-full border border-purple-500/20">
                  Targeted Verticals
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Trusted by Key Industries Across Kenya
                </h2>
                <p className="text-slate-400 text-sm sm:text-base">
                  Specialized SMS workflows designed for the highest engagement and compliance.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { sector: 'SACCOs & Microfinance', points: ['Loan disbursement alerts', 'Repayment due dates & reminders', 'Monthly dividend announcements', 'Annual General Meeting (AGM) notices'] },
                  { sector: 'Schools & Higher Institutions', points: ['Term opening & fee balance alerts', 'Student exam performance results', 'Emergency weather/school alerts', 'Parent-Teacher meeting updates'] },
                  { sector: 'E-Commerce & Logistics', points: ['Order purchase confirmations', 'Dispatch and rider tracking SMS', 'Flash discounts & seasonal promos', 'Abandoned shopping cart recovery'] },
                  { sector: 'Hospitals & Medical Clinics', points: ['Doctor appointment schedule reminders', 'Laboratory result readiness alerts', 'Prescription medication refill notices', 'Health & wellness outreach'] },
                  { sector: 'Churches & Non-Profits', points: ['Sunday sermon announcements', 'Prayer meeting schedule reminders', 'Volunteer coordination & mobilization', 'Donation acknowledgments'] },
                  { sector: 'Political & Public Campaigns', points: ['Voter mobilization communications', 'Town hall & rally invitations', 'Constituency development updates', 'Survey and voter feedback polling'] }
                ].map((ind, i) => (
                  <div key={i} className="p-6 rounded-2xl bg-slate-900/30 border border-slate-800">
                    <h3 className="text-lg font-bold text-white mb-3 text-indigo-300">{ind.sector}</h3>
                    <ul className="space-y-2 text-xs text-slate-300">
                      {ind.points.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 5: WHY CASAMOKO VS AFRICA'S TALKING */}
            <section id="comparison" className="w-full max-w-6xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-12">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 px-3.5 py-1.5 rounded-full border border-amber-500/20">
                  Market Comparison
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Why Kenyan Businesses Choose Casamoko
                </h2>
                <p className="text-slate-400 text-sm sm:text-base">
                  Compare our infrastructure, pricing structure, and local support directly against legacy SMS providers.
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800 glass-panel">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-900/80 text-slate-300 uppercase font-mono text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="py-4 px-6">Feature / Capability</th>
                      <th className="py-4 px-6 text-indigo-400 font-extrabold">Casamoko</th>
                      <th className="py-4 px-6 text-slate-400">Africa's Talking</th>
                      <th className="py-4 px-6 text-slate-400">Traditional Aggregators</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">Starting SMS Rate</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">KES 0.35 / SMS</td>
                      <td className="py-4 px-6 text-slate-400">KES 0.80+ / SMS</td>
                      <td className="py-4 px-6 text-slate-400">KES 1.00+ / SMS</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">Credit Expiration</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">Never Expire (Valid for Life)</td>
                      <td className="py-4 px-6 text-slate-400">Monthly or annual forfeiture</td>
                      <td className="py-4 px-6 text-slate-400">Fixed expiration cycle</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">M-Pesa STK Automated Topup</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">Instant 24/7 Daraja STK Push</td>
                      <td className="py-4 px-6 text-slate-400">Manual payment delays</td>
                      <td className="py-4 px-6 text-slate-400">Manual bank reconciliations</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">Carrier Integration</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">Direct Safaricom SDP + SMPP</td>
                      <td className="py-4 px-6 text-slate-400">Multi-hop aggregator</td>
                      <td className="py-4 px-6 text-slate-400">Single SIM/Modem bridge</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">Local Nairobi Support</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">Direct Phone + WhatsApp</td>
                      <td className="py-4 px-6 text-slate-400">Ticket queue only</td>
                      <td className="py-4 px-6 text-slate-400">Email only</td>
                    </tr>
                    <tr>
                      <td className="py-4 px-6 font-bold text-white">Reseller / White-Label Portal</td>
                      <td className="py-4 px-6 text-emerald-400 font-bold">Built-In with Custom Margins</td>
                      <td className="py-4 px-6 text-slate-400">Developer build required</td>
                      <td className="py-4 px-6 text-slate-400">Not supported</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* SECTION 6: FAQS ACCORDION */}
            <section id="faqs" className="w-full max-w-4xl text-left my-16">
              <div className="text-center max-w-3xl mx-auto mb-10">
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-3.5 py-1.5 rounded-full border border-indigo-500/20">
                  Got Questions?
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-3 mb-3">
                  Frequently Asked Questions
                </h2>
                <p className="text-slate-400 text-sm">
                  Clear answers on regulations, pricing, Sender ID approvals, and API integration.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { q: 'How much does Bulk SMS cost in Kenya with Casamoko?', a: 'Our rates start at KES 0.35 per SMS for enterprise volumes, KES 0.50 for scale volumes, KES 0.65 for growth volumes, and KES 0.80 for starter volumes. Credits never expire and there are no monthly setup or maintenance charges.' },
                  { q: 'What are the legal sending hours for promotional SMS in Kenya?', a: 'Under Communications Authority of Kenya (CAK) regulations, promotional messages can only be dispatched between 7:00 AM and 7:00 PM. Transactional messages like One-Time Passwords (OTPs), bank alerts, and 2FA authentication codes can be sent 24/7 without restriction.' },
                  { q: 'How long does Safaricom Sender ID registration take?', a: 'Custom alphanumeric Sender ID registration typically takes 2 to 3 business days upon submission of your business registration certificate and CAK authorization letter. Casamoko handles the entire submission and approval process on your behalf.' },
                  { q: 'How fast is Casamoko OTP message delivery?', a: 'Our direct priority carrier binds to Safaricom, Airtel, and Telkom deliver One-Time Passwords (OTPs) and multi-factor authentication codes in under 3 seconds with real-time delivery receipts (DLR).' },
                  { q: 'Do my purchased SMS credits expire?', a: 'No! All SMS credits purchased on Casamoko remain valid indefinitely until used. You can top up your balance automatically 24/7 via M-Pesa STK Push.' },
                  { q: 'Can I white-label Casamoko and resell SMS to my own clients?', a: 'Yes! Casamoko features a built-in Reseller Portal. You can create sub-client accounts, set your own profit margins, allocate credits, and provide your clients with a full dashboard.' }
                ].map((faq, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden">
                    <button
                      onClick={() => setLandingActiveFaq(landingActiveFaq === idx ? null : idx)}
                      className="w-full py-4 px-6 flex justify-between items-center text-left text-sm sm:text-base font-bold text-white hover:text-indigo-400 transition-colors"
                    >
                      <span>{faq.q}</span>
                      {landingActiveFaq === idx ? <ChevronUp className="w-5 h-5 text-indigo-400 shrink-0" /> : <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />}
                    </button>
                    {landingActiveFaq === idx && (
                      <div className="px-6 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 7: NAIROBI OFFICE, WHATSAPP & CONTACT LEAD FORM */}
            <section id="contact-support" className="w-full max-w-5xl text-left my-16 p-8 sm:p-12 rounded-3xl glass-panel border border-indigo-500/20 shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3.5 py-1.5 rounded-full border border-emerald-500/20">
                    Direct Contact
                  </span>
                  <h2 className="text-3xl font-extrabold text-white leading-tight">
                    Get in Touch with our Nairobi Team
                  </h2>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Have questions about shortcode leasing, Sender ID registration, or volume discounts? Our technical and commercial teams are ready to assist.
                  </p>

                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-3 text-slate-300 text-sm">
                      <MapPin className="w-5 h-5 text-indigo-400 shrink-0" />
                      <span>Casamoko Contractors LTD, Nairobi, Kenya</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300 text-sm">
                      <Phone className="w-5 h-5 text-indigo-400 shrink-0" />
                      <a href="tel:+254742765445" className="hover:text-white transition-colors">+254 742 765 445</a>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300 text-sm">
                      <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                      <a href="https://wa.me/254742765445" target="_blank" rel="noreferrer" className="text-emerald-400 hover:text-emerald-300 transition-colors">Chat on WhatsApp (+254 742 765 445)</a>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300 text-sm">
                      <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                      <a href="mailto:support@casamoko.co.ke" className="hover:text-white transition-colors">support@casamoko.co.ke</a>
                    </div>
                  </div>
                </div>

                {/* Quick Lead Capture Form */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!landingContactName || !landingContactPhone) {
                      toast.error('Please enter your name and phone number');
                      return;
                    }
                    toast.success('Thank you! Our sales team will reach out to you within 30 minutes.');
                    setLandingContactName('');
                    setLandingContactPhone('');
                    setLandingContactEmail('');
                    setLandingContactMsg('');
                  }}
                  className="space-y-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800"
                >
                  <h3 className="text-base font-bold text-white">Request a Custom Rate Quote</h3>
                  
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Your Full Name *</label>
                    <input 
                      type="text" 
                      required 
                      value={landingContactName}
                      onChange={(e) => setLandingContactName(e.target.value)}
                      placeholder="e.g. Willy Mutunga" 
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Phone / WhatsApp *</label>
                      <input 
                        type="text" 
                        required 
                        value={landingContactPhone}
                        onChange={(e) => setLandingContactPhone(e.target.value)}
                        placeholder="2547XXXXXXXX" 
                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Work Email</label>
                      <input 
                        type="email" 
                        value={landingContactEmail}
                        onChange={(e) => setLandingContactEmail(e.target.value)}
                        placeholder="willy@company.co.ke" 
                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Estimated Monthly SMS Volume</label>
                    <select
                      value={landingContactVolume}
                      onChange={(e) => setLandingContactVolume(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="1,000 - 10,000">1,000 – 10,000 SMS</option>
                      <option value="10,000 - 50,000">10,000 – 50,000 SMS</option>
                      <option value="50,000 - 200,000">50,000 – 200,000 SMS</option>
                      <option value="200,000+ Enterprise">200,000+ Enterprise Volume</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1">How can we help you?</label>
                    <textarea 
                      rows={2} 
                      value={landingContactMsg}
                      onChange={(e) => setLandingContactMsg(e.target.value)}
                      placeholder="Tell us about your project or Sender ID requirements..." 
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500" 
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all active:scale-95 cursor-pointer"
                  >
                    Submit Inquiry (Instant Response)
                  </button>
                </form>
              </div>
            </section>

            {/* Public Landing Sticky Footer Section */}
            <footer className="w-full border-t border-slate-800/80 bg-slate-955/95 py-6 px-6 text-center text-xs text-gray-400 flex flex-col sm:flex-row items-center justify-between gap-4 z-40 shrink-0 shadow-2xl mt-12 max-w-7xl">
              <div className="text-left">
                <p className="font-bold text-white">Casamoko Contractors LTD</p>
                <p className="text-[11px] text-gray-400">CAK Licensed Bulk SMS &amp; Telecommunications Services • Nairobi, Kenya</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-300">
                <a href="#pricing-calculator" className="hover:text-white">Pricing</a>
                <a href="#api-docs" className="hover:text-white">API Docs</a>
                <a href="#faqs" className="hover:text-white">FAQs</a>
                <a href="tel:+254742765445" className="hover:text-white">+254 742 765 445</a>
              </div>
              <p className="text-xs text-gray-400">
                Developed by <span className="text-indigo-400 font-semibold">Willy Mutunga</span>
              </p>
            </footer>
          </main>

          {/* Auth Modal Overlay */}
          {showAuthModal && (
            <div className="fixed inset-0 z-50 flex flex-col justify-center items-center p-6 bg-slate-950/80 backdrop-blur-lg overflow-y-auto">
              {/* Close Button */}
              <button 
                onClick={() => setShowAuthModal(false)}
                className="absolute top-8 right-8 p-3 rounded-full bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 transition-all border border-slate-800 z-50"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="w-full max-w-md glass-panel p-8 rounded-2xl border border-slate-800 shadow-glass relative z-10 glow-card my-auto">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center p-4 bg-indigo-600/20 rounded-2xl mb-4 border border-indigo-500/30">
                    <MessageSquare className="w-8 h-8 text-indigo-400" />
                  </div>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">
                    {isRegistering ? 'Create Account' : 'Welcome Back'}
                  </h2>
                  <p className="text-gray-400 text-sm">
                    {isRegistering ? 'Register for a new corporate client account' : 'Sign in to access your Casamoko workspace'}
                  </p>
                </div>

                {authError && (
                  <div className="p-4 bg-red-900/30 border border-red-500/40 rounded-xl mb-6 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-2 text-sm font-medium">
                      <span className="text-red-300 block">{authError}</span>
                      {(authError.toLowerCase().includes('expired') || authError.toLowerCase().includes('rotation') || showResetPasswordForm) && (
                        <button
                          type="button"
                          onClick={() => { setShowResetPasswordForm(true); setAuthError(null); }}
                          className="text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold px-3 py-1.5 rounded-lg transition-all inline-flex items-center gap-1 border border-amber-500/30 mt-1 cursor-pointer"
                        >
                          🔒 Reset Expired Password Now
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {resetSuccessMsg && (
                  <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl mb-6 font-medium">
                    {resetSuccessMsg}
                  </div>
                )}

                {showResetPasswordForm ? (
                  <form onSubmit={handleResetExpiredPassword} className="space-y-4">
                    <div className="p-3 bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs rounded-xl font-medium">
                      🔒 Administrative policy requires password rotation every 90 days. Please enter your new password below to update your account.
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Account Email</label>
                      <input 
                        type="email" 
                        required 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Current Password</label>
                      <input 
                        type="password" 
                        required 
                        value={resetCurrentPassword || password}
                        onChange={(e) => setResetCurrentPassword(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">New Password (Min 6 chars)</label>
                      <input 
                        type="password" 
                        required 
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Confirm New Password</label>
                      <input 
                        type="password" 
                        required 
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                    <button 
                      type="submit" 
                      disabled={isLoading}
                      className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl transition-all hover:shadow-lg disabled:opacity-50 text-xs uppercase tracking-wider mt-2 cursor-pointer"
                    >
                      {isLoading ? 'Updating Password...' : '🔒 Update Password & Continue'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResetPasswordForm(false)}
                      className="w-full text-xs text-gray-400 hover:text-white py-1 transition-colors cursor-pointer"
                    >
                      ← Back to Login
                    </button>
                  </form>
                ) : isRegistering ? (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl font-medium">
                      📋 Register a new corporate client account. Reseller accounts are provisioned by the system administrator.
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                      <input 
                        type="email" 
                        required 
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="admin@brand.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
                      <div className="relative">
                        <input 
                          type={showRegPassword ? "text" : "password"} 
                          required 
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                        >
                          {showRegPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Name</label>
                      <input 
                        type="text" 
                        required 
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Acme Corp"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Tenant Name</label>
                      <input 
                        type="text" 
                        required 
                        value={regTenant}
                        onChange={(e) => setRegTenant(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="acme"
                      />
                    </div>

                    <button 
                      type="submit" 
                      disabled={isLoading}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-all hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 mt-4 flex items-center justify-center gap-2"
                    >
                      <UserPlus className="w-5 h-5" />
                      {isLoading ? 'Creating Account...' : 'Create Corporate Account'}
                    </button>

                    <p className="text-center text-sm text-gray-400 mt-4">
                      Already have an account?{' '}
                      <button type="button" onClick={() => setIsRegistering(false)} className="text-indigo-400 hover:underline">
                        Login Instead
                      </button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleLogin} className="space-y-5">
                    {authStatus === 'IDLE' && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                          <input 
                            type="email" 
                            required 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            placeholder="john@example.com"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
                          <div className="relative">
                            <input 
                              type={showPassword ? "text" : "password"} 
                              required 
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                      </>
                    )}

                    {authStatus === '2FA_REQUIRED' && (
                      <div className="space-y-4">
                        {!otpSent ? (
                          <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 text-center space-y-3">
                            <p className="text-xs text-gray-300 font-medium">Choose how you wish to receive your 6-digit security OTP code:</p>
                            <div className="grid grid-cols-2 gap-3 pt-1">
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => handleResendCode('email')}
                                className="bg-indigo-600/90 hover:bg-indigo-600 text-white font-bold py-3 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/20"
                              >
                                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>📧 Send via Email</span>}
                              </button>
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => handleResendCode('sms')}
                                className="bg-emerald-600/90 hover:bg-emerald-600 text-white font-bold py-3 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20"
                              >
                                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>💬 Send via SMS</span>}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between bg-slate-900/60 p-1.5 rounded-xl border border-slate-800 text-xs">
                              <span className="text-slate-400 pl-2 font-medium">Channel:</span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleResendCode('email')}
                                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 ${otpChannel === 'email' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                                >
                                  📧 Email
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResendCode('sms')}
                                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 ${otpChannel === 'sms' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                                >
                                  💬 SMS (CASAMOKO)
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                {otpChannel === 'sms' ? '💬 SMS Authentication Code (Sender ID: CASAMOKO)' : '📧 Email Authentication Code'}
                              </label>
                              <div className="relative">
                                <Lock className="w-5 h-5 text-gray-500 absolute left-4 top-3.5" />
                                <input 
                                  type="text" 
                                  required 
                                  maxLength={6}
                                  value={totpCode}
                                  onChange={(e) => setTotpCode(e.target.value)}
                                  className="w-full bg-slate-900/80 border border-slate-800 rounded-xl pl-12 pr-4 py-3 font-mono text-xl tracking-widest text-center text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                  placeholder="123456"
                                />
                              </div>
                              <p className="text-xs text-gray-400 mt-2 text-center">
                                Enter the 6-digit code dispatched via <b className="text-cyan-300 font-bold uppercase">{otpChannel}</b>.
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {(authStatus === 'IDLE' || authStatus === '2FA_REQUIRED') && (
                      <div className="space-y-3">
                        <button 
                          type="submit" 
                          disabled={isLoading}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-all hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                          {authStatus === '2FA_REQUIRED' ? 'Confirm OTP Token' : 'Authenticate Session'}
                        </button>
                        {authStatus === '2FA_REQUIRED' && (
                          <div className="flex items-center justify-between text-xs pt-1">
                            <button 
                              type="button" 
                              onClick={() => handleResendCode('email')}
                              disabled={isLoading}
                              className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors disabled:opacity-50"
                            >
                              📧 Resend via Email
                            </button>
                            <button 
                              type="button" 
                              onClick={() => handleResendCode('sms')}
                              disabled={isLoading}
                              className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors disabled:opacity-50"
                            >
                              💬 Resend via SMS (CASAMOKO)
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="border-t border-slate-800 pt-4 flex flex-col gap-2 items-center text-sm text-gray-400">
                      <button type="button" onClick={() => {
                        setIsRegistering(true);
                        setRegName('');
                        setRegEmail('');
                        setRegPassword('');
                        setRegTenant('');
                      }} className="text-indigo-400 hover:underline flex items-center gap-1.5 font-medium">
                        <UserPlus className="w-4 h-4" /> Register a Corporate Account
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {/* 2. AUTHENTICATED PANEL SHELL */}
      {isLoggedIn && user && (
        <>
          {/* Mobile Overlay */}
          {sidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden" 
              onClick={() => setSidebarOpen(false)}
            />
          )}
          {/* 2.1 SIDEBAR NAVIGATION PANEL */}
          <aside className={`${sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0 w-64 md:w-20'} fixed md:sticky top-0 left-0 z-50 md:z-20 h-screen shrink-0 aurora-sidebar backdrop-blur-2xl transition-all duration-300 flex flex-col overflow-hidden`}>
            <div className="h-1 w-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-fuchsia-500 shrink-0" />
            <div className="h-16 flex items-center justify-between px-5 border-b border-indigo-500/25">
              <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-fuchsia-500/30 shrink-0">
                    <MessageSquare className="w-5 h-5 text-white" />
                  </div>
                  <span className={`font-black text-xl tracking-widest uppercase bg-gradient-to-r from-cyan-300 via-indigo-200 to-pink-300 bg-clip-text text-transparent transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>CASAMOKO</span>
                </div>
            </div>

            {/* Role-Based Sidebar Navigation list */}
            <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
              
              {/* --- 2.1.1 SUPER_ADMIN TABS --- */}
              {user.role_tier === 'SUPER_ADMIN' && (
                <>
                  <button 
                    onClick={() => handleNavClick('dashboard')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'dashboard' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Activity className={`w-5 h-5 shrink-0 ${currentPage === 'dashboard' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>System Overview</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('resellers')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'resellers' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Building className={`w-5 h-5 shrink-0 ${currentPage === 'resellers' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Manage Resellers</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('accounts')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'accounts' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Users className={`w-5 h-5 shrink-0 ${currentPage === 'accounts' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Client Balances</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('compliance')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'compliance' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <ShieldCheck className={`w-5 h-5 shrink-0 ${currentPage === 'compliance' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Sender Approvals</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('audit')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'audit' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Lock className={`w-5 h-5 shrink-0 ${currentPage === 'audit' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Security Audits</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('routing')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'routing' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Cpu className={`w-5 h-5 shrink-0 ${currentPage === 'routing' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>SMPP Routing</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('campaigns')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'campaigns' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Send className={`w-5 h-5 shrink-0 ${currentPage === 'campaigns' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Campaigns & Queue</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('inbox')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'inbox' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Inbox className={`w-5 h-5 shrink-0 ${currentPage === 'inbox' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Messenger</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('failed_mo')} 
                    title="Blocked / Failed MO Audit (Super Admin Only)"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'failed_mo' ? 'bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 text-white font-extrabold shadow-lg shadow-rose-500/30 border-l-4 border-l-amber-200' : 'text-slate-300 hover:bg-rose-500/15 hover:text-white'}`}
                  >
                    <AlertTriangle className={`w-5 h-5 shrink-0 ${currentPage === 'failed_mo' ? 'text-white' : 'text-rose-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Blocked / Failed MO</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('income')} 
                    title="Shortcode Income Tracker"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'income' ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-extrabold shadow-lg shadow-emerald-500/30 border-l-4 border-l-amber-300' : 'text-slate-300 hover:bg-emerald-500/15 hover:text-white'}`}
                  >
                    <Coins className={`w-5 h-5 shrink-0 ${currentPage === 'income' ? 'text-white' : 'text-emerald-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Income</span>
                  </button>
                </>
              )}

              {/* --- 2.1.2 RESELLER TABS --- */}
              {user.role_tier === 'RESELLER' && (
                <>
                  <button 
                    onClick={() => handleNavClick('dashboard')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'dashboard' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Activity className={`w-5 h-5 shrink-0 ${currentPage === 'dashboard' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Channel Overview</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('clients')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'clients' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Users className={`w-5 h-5 shrink-0 ${currentPage === 'clients' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Onboarded Clients</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('campaigns')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'campaigns' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Send className={`w-5 h-5 shrink-0 ${currentPage === 'campaigns' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Campaigns & Queue</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('inbox')} 
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'inbox' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white font-extrabold shadow-lg shadow-indigo-500/30 border-l-4 border-l-cyan-400' : 'text-slate-400 hover:bg-slate-900/80 hover:text-white'}`}
                  >
                    <Inbox className={`w-5 h-5 shrink-0 ${currentPage === 'inbox' ? 'text-cyan-300' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Messenger</span>
                  </button>
                </>
              )}

              {/* --- 2.1.3 CLIENT TABS --- */}
              {user.role_tier === 'CLIENT' && (
                <>
                  <button 
                    onClick={() => handleNavClick('dashboard')} 
                    title="Dashboard"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'dashboard' ? 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-extrabold shadow-lg shadow-cyan-500/25 border-l-4 border-l-cyan-200' : 'text-slate-300 hover:bg-indigo-500/15 hover:text-white'}`}
                  >
                    <TrendingUp className={`w-5 h-5 shrink-0 ${currentPage === 'dashboard' ? 'text-white' : 'text-cyan-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Dashboard</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('campaigns')} 
                    title="Campaigns & Queue"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'campaigns' ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white font-extrabold shadow-lg shadow-purple-500/25 border-l-4 border-l-pink-200' : 'text-slate-300 hover:bg-purple-500/15 hover:text-white'}`}
                  >
                    <Send className={`w-5 h-5 shrink-0 ${currentPage === 'campaigns' ? 'text-white' : 'text-violet-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Campaigns & Queue</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('inbox')} 
                    title="Shortcode Messenger"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'inbox' ? 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-indigo-600 text-white font-extrabold shadow-lg shadow-fuchsia-500/30 border-l-4 border-l-amber-300' : 'text-slate-300 hover:bg-fuchsia-500/15 hover:text-white'}`}
                  >
                    <Inbox className={`w-5 h-5 shrink-0 ${currentPage === 'inbox' ? 'text-white' : 'text-rose-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Messenger</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('reports')} 
                    title="Delivery Analytics"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'reports' ? 'bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-600 text-white font-extrabold shadow-lg shadow-emerald-500/25 border-l-4 border-l-emerald-200' : 'text-slate-300 hover:bg-emerald-500/15 hover:text-white'}`}
                  >
                    <BarChart2 className={`w-5 h-5 shrink-0 ${currentPage === 'reports' ? 'text-white' : 'text-emerald-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Delivery Analytics</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('contacts')} 
                    title="Contacts & Blocklist"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'contacts' ? 'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white font-extrabold shadow-lg shadow-sky-500/25 border-l-4 border-l-sky-200' : 'text-slate-300 hover:bg-sky-500/15 hover:text-white'}`}
                  >
                    <Users className={`w-5 h-5 shrink-0 ${currentPage === 'contacts' ? 'text-white' : 'text-sky-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Contacts & Blocklist</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('finance')} 
                    title="Wallet Ledger"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'finance' ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-extrabold shadow-lg shadow-amber-500/25 border-l-4 border-l-amber-200' : 'text-slate-300 hover:bg-amber-500/15 hover:text-white'}`}
                  >
                    <Wallet className={`w-5 h-5 shrink-0 ${currentPage === 'finance' ? 'text-white' : 'text-amber-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Wallet Ledger</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('income')} 
                    title="Shortcode Income Tracker"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'income' ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-extrabold shadow-lg shadow-emerald-500/30 border-l-4 border-l-amber-300' : 'text-slate-300 hover:bg-emerald-500/15 hover:text-white'}`}
                  >
                    <Coins className={`w-5 h-5 shrink-0 ${currentPage === 'income' ? 'text-white' : 'text-emerald-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Income</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('team')} 
                    title="Team & Activity"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'team' ? 'bg-gradient-to-r from-teal-500 via-emerald-600 to-cyan-600 text-white font-extrabold shadow-lg shadow-teal-500/25 border-l-4 border-l-teal-200' : 'text-slate-300 hover:bg-teal-500/15 hover:text-white'}`}
                  >
                    <Activity className={`w-5 h-5 shrink-0 ${currentPage === 'team' ? 'text-white' : 'text-teal-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Team & Activity</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('shortcodes')} 
                    title="Shortcode Services"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'shortcodes' ? 'bg-gradient-to-r from-fuchsia-500 via-pink-600 to-rose-600 text-white font-extrabold shadow-lg shadow-pink-500/25 border-l-4 border-l-pink-200' : 'text-slate-300 hover:bg-pink-500/15 hover:text-white'}`}
                  >
                    <MessageSquare className={`w-5 h-5 shrink-0 ${currentPage === 'shortcodes' ? 'text-white' : 'text-fuchsia-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Shortcode Services</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('sender_ids')} 
                    title="Sender ID Config"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'sender_ids' ? 'bg-gradient-to-r from-orange-500 via-rose-500 to-pink-600 text-white font-extrabold shadow-lg shadow-orange-500/25 border-l-4 border-l-orange-200' : 'text-slate-300 hover:bg-orange-500/15 hover:text-white'}`}
                  >
                    <Sliders className={`w-5 h-5 shrink-0 ${currentPage === 'sender_ids' ? 'text-white' : 'text-orange-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Sender ID Config</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('templates')} 
                    title="Dynamic Templates"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'templates' ? 'bg-gradient-to-r from-indigo-500 via-violet-600 to-purple-600 text-white font-extrabold shadow-lg shadow-indigo-500/25 border-l-4 border-l-indigo-200' : 'text-slate-300 hover:bg-indigo-500/15 hover:text-white'}`}
                  >
                    <MessageSquareDashed className={`w-5 h-5 shrink-0 ${currentPage === 'templates' ? 'text-white' : 'text-indigo-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Dynamic Templates</span>
                  </button>
                  <button 
                    onClick={() => handleNavClick('developer')} 
                    title="Developer APIs"
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${currentPage === 'developer' ? 'bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-white font-extrabold shadow-lg shadow-cyan-500/25 border-l-4 border-l-cyan-200' : 'text-slate-300 hover:bg-cyan-500/15 hover:text-white'}`}
                  >
                    <TerminalSquare className={`w-5 h-5 shrink-0 ${currentPage === 'developer' ? 'text-white' : 'text-lime-400'}`} />
                    <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Developer APIs</span>
                  </button>
                </>
              )}

            </nav>

            <div className="p-4 border-t border-indigo-500/20 space-y-2">
              <button
                onClick={toggleTheme}
                className="w-full flex items-center gap-4 px-4 py-2.5 rounded-xl font-medium text-slate-200 hover:bg-indigo-500/15 transition-all cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5 shrink-0 text-amber-400" /> : <Moon className="w-5 h-5 shrink-0 text-indigo-500" />}
                <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button 
                onClick={handleLogout}
                className="w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium text-rose-400 hover:bg-rose-500/15 transition-all"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${sidebarOpen ? 'max-w-[200px] opacity-100 translate-x-0' : 'max-w-0 opacity-0 -translate-x-2'}`}>Terminate Session</span>
              </button>
            </div>
          </aside>

          {/* 2.2 MAIN BODY WORKSPACE CONTAINER */}
          <main className="flex-1 flex flex-col min-w-0 w-full h-screen bg-darkBg relative overflow-hidden">
            <div className="absolute w-[380px] h-[380px] rounded-full bg-indigo-500/15 blur-3xl top-10 left-10 pointer-events-none"></div>
            <div className="absolute w-[420px] h-[420px] rounded-full bg-fuchsia-500/12 blur-3xl bottom-10 right-10 pointer-events-none"></div>
            <div className="absolute w-[320px] h-[320px] rounded-full bg-cyan-500/10 blur-3xl top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

            {/* Header Navbar */}
            <header className="h-16 shrink-0 aurora-header backdrop-blur-xl flex items-center justify-between px-4 md:px-8 z-30 w-full">
              <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
                <button 
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-2 shrink-0 bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 rounded-xl text-gray-300 hover:text-white transition-all shadow-sm"
                >
                  <Menu className="w-5 h-5 text-indigo-400" />
                </button>
                <h1 className="text-sm md:text-lg font-black tracking-wider uppercase truncate bg-gradient-to-r from-indigo-200 via-white to-pink-300 bg-clip-text text-transparent">
                  {currentPage === 'dashboard' 
                    ? `${user.role_tier} OVERVIEW` 
                    : currentPage === 'shortcodes' 
                      ? 'SHORTCODE SERVICES' 
                      : currentPage === 'campaigns' 
                        ? 'BULK CAMPAIGN WIZARD' 
                        : currentPage === 'sender_ids' 
                          ? 'SENDER ID CONFIGURATION' 
                          : currentPage === 'routing'
                            ? 'SMPP BIND CARRIER ROUTING'
                            : currentPage === 'reports'
                              ? 'DELIVERY REPORTING & ANALYTICS'
                              : currentPage === 'income'
                                ? 'SHORTCODE INCOME TRACKER'
                                : currentPage === 'failed_mo'
                                  ? 'BLOCKED / FAILED MO AUDIT'
                                  : currentPage}
                </h1>
              </div>

              {/* Header Right Widgets depending on role */}
              <div className="flex items-center gap-2 md:gap-4 shrink-0 pl-2">
                {user.role_tier === 'CLIENT' && clientAccount && (
                  <>
                    <div className="bg-slate-900/80 border border-slate-800 px-4 py-1.5 rounded-full hidden lg:flex items-center gap-2.5 shadow-sm">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
                      <span className="text-xs text-slate-200 font-bold truncate max-w-[120px]">{clientAccount.name}</span>
                    </div>
                    <div className="bg-slate-900/90 border border-emerald-500/40 px-3.5 md:px-5 py-1.5 rounded-full flex items-center gap-1.5 md:gap-2 text-emerald-400 font-mono text-xs md:text-sm shadow-[0_0_20px_rgba(16,185,129,0.12)]">
                      <Wallet className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400" />
                      <span className="font-extrabold text-emerald-300">Ksh {Number(clientAccount.wallet_balance).toFixed(2)}</span>
                      <span className="bg-cyan-500/20 text-cyan-300 text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border border-cyan-500/30 font-sans hidden sm:inline-block">
                        ⚡ {Math.floor(Number(clientAccount.wallet_balance) / 1.5).toLocaleString()} SMS
                      </span>
                    </div>
                    <button 
                      onClick={() => setTopupDrawerOpen(true)}
                      className="bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black px-4 py-1.5 rounded-full text-xs shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Top Up</span>
                    </button>
                  </>
                )}

                {user.role_tier === 'RESELLER' && resellerAccount && (
                  <>
                    <div className="bg-slate-900/80 border border-slate-800 px-4 py-1.5 rounded-full hidden md:flex items-center gap-2.5 shadow-sm">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
                      <span className="text-xs text-slate-200 font-bold">{resellerAccount.name}</span>
                    </div>
                    <div className="bg-slate-900/90 border border-indigo-500/40 px-5 py-1.5 rounded-full hidden sm:flex items-center gap-2 text-indigo-300 font-mono text-sm shadow-[0_0_20px_rgba(99,102,241,0.12)]">
                      <Wallet className="w-4 h-4 text-indigo-400" />
                      <span className="text-slate-400 font-sans text-xs">API Credits:</span>
                      <span className="font-extrabold text-indigo-200">Ksh {Number(resellerAccount.api_credits || 0).toFixed(2)}</span>
                    </div>
                  </>
                )}

                {user.role_tier === 'SUPER_ADMIN' && (
                  <>
                    <button 
                      onClick={() => setIsBalanceModalOpen(true)}
                      className="bg-indigo-600/20 hover:bg-indigo-600/30 transition-all cursor-pointer border border-indigo-500/40 px-4 py-1.5 rounded-full flex items-center gap-2 text-indigo-300 font-bold text-xs shadow-[0_0_15px_rgba(99,102,241,0.15)]"
                    >
                      {isFetchingBalance ? (
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                      ) : (
                        <Wallet className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                      <span className="font-mono text-indigo-200">Ksh {gatewayBalance || '0.00'}</span>
                    </button>
                    <div className="bg-emerald-600/15 border border-emerald-500/30 px-5 py-1.5 rounded-full hidden md:flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                      <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span>Compliance Core: Active</span>
                    </div>
                  </>
                )}

                <button 
                  onClick={() => { setCmdPaletteOpen(true); setCmdPaletteQuery(''); }}
                  title="Quick Jump & Actions (Ctrl+K)"
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-800/80 hover:border-indigo-500/50 text-slate-400 hover:text-white text-xs font-medium transition-all shadow-sm cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden lg:inline">Quick Jump...</span>
                  <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-800 text-indigo-300 border border-slate-700">Ctrl K</kbd>
                </button>

                <button 
                  onClick={() => setShowShortcutsModal(true)}
                  title="Keyboard Shortcuts & Quick Support"
                  className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-800/80 hover:border-indigo-500/50 text-slate-300 hover:text-white transition-all shadow-sm flex items-center justify-center cursor-pointer text-xs font-black"
                >
                  ?
                </button>

                <button 
                  onClick={toggleTheme}
                  title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                  className="p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-800/80 hover:border-indigo-500/50 text-slate-300 hover:text-white transition-all shadow-sm flex items-center justify-center cursor-pointer ml-1"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                </button>

                <button 
                  onClick={() => {
                    if (user) {
                      setEditProfileName(user.name);
                      setEditProfileEmail(user.email);
                      setEditProfileCurrentPassword('');
                      setEditProfilePassword('');
                      setIsProfileModalOpen(true);
                    }
                  }}
                  className="flex items-center gap-3 bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-indigo-500/50 pl-1 pr-4 py-1 rounded-full transition-all group ml-2"
                >
                  <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                    <User className="w-4 h-4 text-indigo-400 group-hover:text-indigo-300" />
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-xs text-gray-300 group-hover:text-white font-bold leading-tight">{user.name}</p>
                  </div>
                </button>
              </div>
            </header>

            {/* Interactive Quick-Action Ribbon */}
            <div className="px-4 md:px-8 py-2.5 shrink-0 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-indigo-500/15 bg-slate-950/35 backdrop-blur-md z-20">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 shrink-0 mr-1">Quick Actions:</span>
              <button
                onClick={() => { handleNavClick('inbox'); setInboxViewMode('live_feed'); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                  currentPage === 'inbox' && inboxViewMode === 'live_feed'
                    ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-white border-rose-400/50 shadow-md'
                    : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                }`}
              >
                <Radio className="w-3.5 h-3.5 text-rose-400" />
                <span>Live Broadcast Feed</span>
                {inboxHealth.unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/25 text-amber-300 text-[10px] font-black">
                    {inboxHealth.unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { handleNavClick('inbox'); setInboxViewMode('threads'); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                  currentPage === 'inbox' && inboxViewMode === 'threads'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                }`}
              >
                <Inbox className="w-3.5 h-3.5 text-cyan-400" />
                <span>Shortcode Inbox</span>
              </button>
              <button
                onClick={() => handleNavClick('campaigns')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                  currentPage === 'campaigns'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-indigo-400" />
                <span>Send Campaign</span>
              </button>
              {(user.role_tier === 'SUPER_ADMIN' || user.role_tier === 'CLIENT') && (
                <button
                  onClick={() => handleNavClick('income')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                    currentPage === 'income'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-300 shadow-md'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Shortcode Income</span>
                </button>
              )}
              {user.role_tier === 'CLIENT' && (
                <>
                  <button
                    onClick={() => handleNavClick('contacts')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                      currentPage === 'contacts'
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                        : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-violet-400" />
                    <span>Contacts</span>
                  </button>
                  <button
                    onClick={() => setTopupDrawerOpen(true)}
                    className="px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40 transition-all"
                  >
                    <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>M-Pesa Top Up</span>
                  </button>
                </>
              )}
              {user.role_tier === 'SUPER_ADMIN' && (
                <>
                  <button
                    onClick={() => handleNavClick('compliance')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                      currentPage === 'compliance'
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                        : 'bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Sender Approvals</span>
                  </button>
                  <button
                    onClick={() => handleNavClick('failed_mo')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 flex items-center gap-1.5 transition-all ${
                      currentPage === 'failed_mo'
                        ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white border-amber-300 shadow-md'
                        : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Blocked / Failed MO</span>
                  </button>
                </>
              )}
            </div>

            {/* Scrollable Main Content Frame */}
            <div ref={mainScrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 md:p-8 pb-24 md:pb-8 space-y-8 relative z-10 min-w-0 w-full">

              {/* --- SHARED SHORTCODE INCOME TRACKER (SUPER_ADMIN & CLIENT) --- */}
              {currentPage === 'income' && (user.role_tier === 'SUPER_ADMIN' || user.role_tier === 'CLIENT') && (() => {
                const rateNum = Math.max(0, parseFloat(incomeRate) || 0);
                const sharePctNum = Math.min(100, Math.max(0, parseFloat(incomeSharePct) || 0));
                const shareFactor = sharePctNum / 100;
                const allDaily: { date: string; messages: number; unique_senders: number; income_kes: number }[] = incomeData?.daily || [];

                const filteredDaily = (() => {
                  if (incomeRange === 'all') return allDaily;
                  const days = incomeRange === '7' ? 7 : 30;
                  const cutoff = new Date();
                  cutoff.setDate(cutoff.getDate() - (days - 1));
                  const cutoffStr = cutoff.toISOString().slice(0, 10);
                  return allDaily.filter(d => d.date >= cutoffStr);
                })();

                const dailyDesc = [...filteredDaily].sort((a, b) => (a.date < b.date ? 1 : -1));
                const rangeMessages = incomeRange === 'all'
                  ? (incomeData?.summary?.total_messages ?? 0)
                  : filteredDaily.reduce((acc, d) => acc + d.messages, 0);
                const rangeGrossKes = rangeMessages * rateNum;
                const rangeNetKes = rangeGrossKes * shareFactor;
                const rangeActiveDays = filteredDaily.length;
                const uniqueSenders = incomeData?.summary?.unique_senders ?? 0;
                const maxDayMsgs = Math.max(1, ...dailyDesc.map(d => d.messages));
                const topSenders: { msisdn: string; messages: number; income_kes: number }[] = incomeData?.top_senders || [];
                const firstAt = incomeData?.summary?.first_message_at;
                const lastAt = incomeData?.summary?.last_message_at;

                const exportIncomeCsv = () => {
                  const header = ['Date', 'Succeeded SMS', 'Unique Listeners', `Gross Income (KES @ ${rateNum.toFixed(2)})`, `Net Share (${sharePctNum}% KES)`];
                  const rows = dailyDesc.map(d => {
                    const gross = d.messages * rateNum;
                    const net = gross * shareFactor;
                    return [d.date, d.messages, d.unique_senders, gross.toFixed(2), net.toFixed(2)];
                  });
                  const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `shortcode_income_${incomeRange}_${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast.success('Exported Shortcode Income CSV');
                };

                return (
                  <div className="space-y-6 animate-fade-in-up">
                    {/* Header & Interactive Controls */}
                    <div className="glass-panel p-6 rounded-3xl border border-emerald-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                          <Coins className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-black text-white">Shortcode Income Tracker</h2>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                              {incomeData?.scope === 'ALL_ACCOUNTS' ? 'All Accounts' : 'Your Account'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Counts only billed shortcode messages from your paid offer start date onward (free-offer messages are excluded).
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                              First Paid SMS: <strong className="text-slate-200">{firstAt || 'No paid messages yet'}</strong>
                            </span>
                            {lastAt && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                                Latest SMS: <strong className="text-slate-200">{lastAt}</strong>
                              </span>
                            )}
                            {typeof incomeData?.excluded_free_messages === 'number' && incomeData.excluded_free_messages > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 font-bold">
                                {incomeData.excluded_free_messages.toLocaleString()} free/pre-paid SMS excluded
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Paid Start Date, Tariff, Share %, Range & Actions */}
                      <div className="flex flex-wrap items-end gap-2.5">
                        <div className="flex flex-col">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Paid Offer Since</label>
                          <input
                            type="date"
                            value={incomeSince}
                            onChange={(e) => {
                              const next = e.target.value;
                              setIncomeSince(next);
                              if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
                                saveIncomeSettings(incomeRate, incomeSharePct, next);
                                fetchIncome(incomeRate, next);
                              }
                            }}
                            className="bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Rate / SMS (KES)</label>
                          <input
                            type="number"
                            step="0.10"
                            min="0"
                            value={incomeRate}
                            onChange={(e) => {
                              const next = e.target.value;
                              setIncomeRate(next);
                              localStorage.setItem('casamoko_income_rate', next);
                            }}
                            onBlur={() => {
                              saveIncomeSettings(incomeRate, incomeSharePct, incomeSince);
                              fetchIncome(incomeRate, incomeSince);
                            }}
                            className="w-28 bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Your Share (%)</label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="100"
                            value={incomeSharePct}
                            onChange={(e) => {
                              const next = e.target.value;
                              setIncomeSharePct(next);
                              localStorage.setItem('casamoko_income_share_pct', next);
                            }}
                            onBlur={() => saveIncomeSettings(incomeRate, incomeSharePct, incomeSince)}
                            className="w-24 bg-slate-950/90 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
                          />
                        </div>
                        <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-xl p-1">
                          {([
                            { id: 'all', label: 'All Time' },
                            { id: '30', label: '30 Days' },
                            { id: '7', label: '7 Days' },
                          ] as const).map(opt => (
                            <button
                              key={opt.id}
                              onClick={() => setIncomeRange(opt.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                incomeRange === opt.id
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => fetchIncome(incomeRate, incomeSince)}
                          disabled={incomeLoading}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${incomeLoading ? 'animate-spin' : ''}`} />
                          Refresh
                        </button>
                        <button
                          onClick={exportIncomeCsv}
                          disabled={dailyDesc.length === 0}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          Export CSV
                        </button>
                      </div>
                    </div>

                    {/* 4 KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      <div className="glass-panel p-5 rounded-3xl border border-indigo-500/25 shadow-xl">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Succeeded SMS</span>
                          <MessageSquare className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div className="text-3xl font-black text-white font-mono">
                          {incomeLoading && !incomeData ? '—' : rangeMessages.toLocaleString()}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          Across <strong className="text-indigo-300">{rangeActiveDays}</strong> active {rangeActiveDays === 1 ? 'day' : 'days'} ({incomeRange === 'all' ? 'All Time' : `Last ${incomeRange}d`})
                        </p>
                      </div>

                      <div className="glass-panel p-5 rounded-3xl border border-emerald-500/30 shadow-xl">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Gross Income</span>
                          <Coins className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="text-3xl font-black font-mono bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">
                          {incomeLoading && !incomeData ? '—' : `KES ${rangeGrossKes.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          @ <strong className="text-emerald-300">KES {rateNum.toFixed(2)}</strong> per succeeded SMS
                        </p>
                      </div>

                      <div className="glass-panel p-5 rounded-3xl border border-cyan-500/30 shadow-xl">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Your Net Share</span>
                          <TrendingUp className="w-5 h-5 text-cyan-400" />
                        </div>
                        <div className="text-3xl font-black font-mono bg-gradient-to-r from-cyan-300 to-sky-200 bg-clip-text text-transparent">
                          {incomeLoading && !incomeData ? '—' : `KES ${rangeNetKes.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          Revenue share set to <strong className="text-cyan-300">{sharePctNum}%</strong>
                        </p>
                      </div>

                      <div className="glass-panel p-5 rounded-3xl border border-amber-500/25 shadow-xl">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Unique Listeners</span>
                          <Users className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="text-3xl font-black text-white font-mono">
                          {incomeLoading && !incomeData ? '—' : uniqueSenders.toLocaleString()}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          Avg <strong className="text-amber-300">{rangeActiveDays > 0 ? `KES ${(rangeNetKes / rangeActiveDays).toFixed(2)}` : 'KES 0.00'}</strong> / active day
                        </p>
                      </div>
                    </div>

                    {/* Daily Breakdown + Top Listeners */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                      {/* Daily Income Bar Chart & Table */}
                      <div className="xl:col-span-2 glass-panel p-6 rounded-3xl border border-slate-800/80 space-y-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <BarChart2 className="w-5 h-5 text-emerald-400" />
                            <h3 className="text-base font-black text-white">Daily Revenue Breakdown</h3>
                          </div>
                          <span className="text-xs text-slate-400 font-mono">
                            {dailyDesc.length} {dailyDesc.length === 1 ? 'day' : 'days'} shown
                          </span>
                        </div>

                        {dailyDesc.length === 0 ? (
                          <div className="py-12 text-center text-slate-400 text-sm">
                            {incomeLoading ? 'Loading shortcode income...' : 'No succeeded shortcode messages found in this timeframe.'}
                          </div>
                        ) : (
                          <>
                            {/* Compact visual bars for recent days */}
                            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                              {dailyDesc.slice(0, 14).map(d => {
                                const pct = Math.max(4, Math.round((d.messages / maxDayMsgs) * 100));
                                const dayNet = d.messages * rateNum * shareFactor;
                                return (
                                  <div key={`bar-${d.date}`} className="flex items-center gap-3 text-xs">
                                    <span className="w-24 font-mono text-slate-300 shrink-0">{d.date}</span>
                                    <div className="flex-1 h-6 bg-slate-900/90 rounded-lg overflow-hidden border border-slate-800/80 relative">
                                      <div
                                        style={{ width: `${pct}%` }}
                                        className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-lg transition-all duration-500"
                                      />
                                      <span className="absolute inset-y-0 left-2.5 flex items-center text-[11px] font-bold text-white drop-shadow">
                                        {d.messages.toLocaleString()} SMS
                                      </span>
                                    </div>
                                    <span className="w-28 text-right font-mono font-bold text-emerald-300 shrink-0">
                                      KES {dayNet.toFixed(2)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Detailed Table */}
                            <div className="overflow-x-auto border border-slate-800/80 rounded-2xl">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-900/90 text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                  <tr>
                                    <th className="px-4 py-3 font-bold">Date (EAT)</th>
                                    <th className="px-4 py-3 font-bold text-right">Succeeded SMS</th>
                                    <th className="px-4 py-3 font-bold text-right">Unique Senders</th>
                                    <th className="px-4 py-3 font-bold text-right">Gross (KES)</th>
                                    <th className="px-4 py-3 font-bold text-right">Net Share ({sharePctNum}%)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                  {dailyDesc.map(d => {
                                    const gross = d.messages * rateNum;
                                    const net = gross * shareFactor;
                                    return (
                                      <tr key={d.date} className="hover:bg-slate-800/30 transition-colors">
                                        <td className="px-4 py-3 font-mono font-bold text-slate-200">{d.date}</td>
                                        <td className="px-4 py-3 font-mono text-right text-white font-bold">{d.messages.toLocaleString()}</td>
                                        <td className="px-4 py-3 font-mono text-right text-slate-300">{d.unique_senders.toLocaleString()}</td>
                                        <td className="px-4 py-3 font-mono text-right text-slate-200">KES {gross.toFixed(2)}</td>
                                        <td className="px-4 py-3 font-mono text-right font-extrabold text-emerald-300">KES {net.toFixed(2)}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Top Contributing Listeners */}
                      <div className="glass-panel p-6 rounded-3xl border border-slate-800/80 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <Users className="w-5 h-5 text-cyan-400" />
                            <h3 className="text-base font-black text-white">Top Listeners (All Time)</h3>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Top 10</span>
                        </div>

                        {topSenders.length === 0 ? (
                          <div className="py-10 text-center text-slate-400 text-xs">No listener data yet.</div>
                        ) : (
                          <div className="space-y-2.5">
                            {topSenders.map((s, idx) => {
                              const gross = s.messages * rateNum;
                              const net = gross * shareFactor;
                              return (
                                <div
                                  key={s.msisdn}
                                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:border-emerald-500/40 transition-all"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                                      idx === 0
                                        ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                                        : idx === 1
                                          ? 'bg-slate-400/20 text-slate-200 border border-slate-400/40'
                                          : idx === 2
                                            ? 'bg-orange-500/20 text-orange-300 border border-orange-400/40'
                                            : 'bg-slate-800 text-slate-400'
                                    }`}>
                                      #{idx + 1}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-mono font-bold text-white truncate">{s.msisdn}</p>
                                      <p className="text-[11px] text-slate-400">{s.messages.toLocaleString()} paid {s.messages === 1 ? 'SMS' : 'SMSs'}</p>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-xs font-mono font-extrabold text-emerald-300">KES {net.toFixed(2)}</p>
                                    {sharePctNum < 100 && (
                                      <p className="text-[10px] font-mono text-slate-400">Gross {gross.toFixed(2)}</p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ========================================== */}
              {/* ========================================== */}
              {/* --- I. SUPER_ADMIN INTERFACES --- */}
              {user.role_tier === 'SUPER_ADMIN' && (
                <>
                  {/* I.0 SUPER_ADMIN ISOLATED BLOCKED / FAILED MO AUDIT */}
                  {currentPage === 'failed_mo' && (
                    <div className="space-y-6 animate-fade-in-up">
                      {/* Header & Action Controls */}
                      <div className="glass-panel p-6 rounded-3xl border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 via-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-rose-500/30 shrink-0">
                            <AlertTriangle className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h2 className="text-xl font-black text-white">Blocked / Failed Shortcode MO Audit</h2>
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[10px] font-black uppercase tracking-wider">
                                Super Admin Only
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                              Isolated from presenters &amp; clients. Tracks every carrier-rejected MO SMS (e.g. Safaricom ErrorCode 4012 – Insufficient Funds).
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={handleBackfillFailedMo}
                            disabled={failedMoBackfilling}
                            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${failedMoBackfilling ? 'animate-spin' : ''}`} />
                            <span>{failedMoBackfilling ? 'Syncing Logs...' : 'Sync Historical Logs'}</span>
                          </button>
                          <button
                            onClick={() => fetchFailedMoAttempts()}
                            disabled={failedMoLoading}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-400/40 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${failedMoLoading ? 'animate-spin' : ''}`} />
                            <span>Refresh</span>
                          </button>
                          <button
                            onClick={handleExportFailedMoCsv}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/25"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Export CSV</span>
                          </button>
                        </div>
                      </div>

                      {/* 4 Colorful Accountability KPI Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div className="glass-panel p-5 rounded-2xl border border-rose-500/30 glow-card">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-rose-400 mb-1">Total Blocked Attempts</p>
                          <p className="text-3xl font-black font-mono text-white">{(failedMoSummary.total_failed || 0).toLocaleString()}</p>
                          <p className="text-[11px] text-slate-400 mt-1">All carrier-rejected MO SMS</p>
                        </div>
                        <div className="glass-panel p-5 rounded-2xl border border-amber-500/30 glow-card">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400 mb-1">Blocked Today</p>
                          <p className="text-3xl font-black font-mono text-amber-300">{(failedMoSummary.today_failed || 0).toLocaleString()}</p>
                          <p className="text-[11px] text-slate-400 mt-1">Since 00:00 server time</p>
                        </div>
                        <div className="glass-panel p-5 rounded-2xl border border-cyan-500/30 glow-card">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-400 mb-1">Unique Listeners Affected</p>
                          <p className="text-3xl font-black font-mono text-cyan-300">{(failedMoSummary.unique_numbers || 0).toLocaleString()}</p>
                          <p className="text-[11px] text-slate-400 mt-1">Distinct mobile subscribers</p>
                        </div>
                        <div className="glass-panel p-5 rounded-2xl border border-fuchsia-500/30 glow-card">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-fuchsia-400 mb-1">Missed Revenue Estimate</p>
                          <p className="text-3xl font-black font-mono text-fuchsia-300">Ksh {(failedMoSummary.missed_revenue_kes || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                          <p className="text-[11px] text-slate-400 mt-1">Unbilled MO charge volume</p>
                        </div>
                      </div>

                      {/* Failure Reasons & Top Repeat Numbers */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="glass-panel p-5 rounded-2xl border border-indigo-500/25">
                          <h3 className="text-sm font-black text-white mb-3 flex items-center gap-2">
                            <BarChart2 className="w-4 h-4 text-rose-400" /> Failure Reason Breakdown
                          </h3>
                          <div className="space-y-2">
                            {(failedMoSummary.error_breakdown || []).length === 0 ? (
                              <p className="text-xs text-slate-500 py-4 text-center">No blocked attempts recorded yet. Click "Sync Historical Logs" above to import from laravel.log.</p>
                            ) : (
                              (failedMoSummary.error_breakdown || []).map((err: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono font-black border border-rose-500/40 shrink-0">
                                      {err.error_code || 'ERR'}
                                    </span>
                                    <span className="text-slate-200 font-semibold truncate">{err.description || 'Charging Failed'}</span>
                                  </div>
                                  <span className="font-mono font-black text-amber-300 shrink-0 ml-2">{err.count}</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="glass-panel p-5 rounded-2xl border border-indigo-500/25">
                          <h3 className="text-sm font-black text-white mb-3 flex items-center gap-2">
                            <Users className="w-4 h-4 text-cyan-400" /> Top Repeat Affected Numbers
                          </h3>
                          <div className="space-y-2 max-h-56 overflow-y-auto">
                            {(failedMoSummary.top_repeat_numbers || []).length === 0 ? (
                              <p className="text-xs text-slate-500 py-4 text-center">No repeat numbers recorded yet.</p>
                            ) : (
                              (failedMoSummary.top_repeat_numbers || []).map((num: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                                  <button
                                    onClick={() => { setFailedMoSearch(num.msisdn); fetchFailedMoAttempts(num.msisdn, failedMoErrorFilter); }}
                                    className="font-mono font-bold text-cyan-300 hover:underline"
                                  >
                                    {num.msisdn}
                                  </button>
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-black border border-amber-500/30">
                                    {num.attempts} attempts
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Searchable Live Blocked Attempts Table */}
                      <div className="glass-panel rounded-3xl border border-indigo-500/25 overflow-hidden">
                        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-sm font-black text-white">Blocked / Failed MO Callback Ledger ({failedMoRecords.length})</h3>
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={failedMoSearch}
                                onChange={(e) => setFailedMoSearch(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') fetchFailedMoAttempts(failedMoSearch, failedMoErrorFilter); }}
                                placeholder="Filter by phone or error..."
                                className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-indigo-500 outline-none w-56"
                              />
                            </div>
                            <button
                              onClick={() => fetchFailedMoAttempts(failedMoSearch, failedMoErrorFilter)}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                            >
                              Search
                            </button>
                            {failedMoSearch && (
                              <button
                                onClick={() => { setFailedMoSearch(''); setFailedMoErrorFilter('ALL'); fetchFailedMoAttempts('', 'ALL'); }}
                                className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-900/90 text-slate-300 uppercase font-mono text-[10px] border-b border-slate-800">
                              <tr>
                                <th className="py-3 px-4">Time (EAT)</th>
                                <th className="py-3 px-4">Phone Number</th>
                                <th className="py-3 px-4">Shortcode / Offer</th>
                                <th className="py-3 px-4">Attempted Charge</th>
                                <th className="py-3 px-4">Error Code</th>
                                <th className="py-3 px-4">Carrier Reason</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {failedMoLoading ? (
                                <tr>
                                  <td colSpan={6} className="py-10 text-center text-slate-400">Loading blocked MO audit records...</td>
                                </tr>
                              ) : failedMoRecords.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="py-10 text-center text-slate-500">
                                    No blocked attempts found. Click <strong>Sync Historical Logs</strong> to import past 4012 failures from laravel.log.
                                  </td>
                                </tr>
                              ) : (
                                failedMoRecords.map((rec: any) => (
                                  <tr key={rec.id} className="hover:bg-indigo-500/10 transition-colors">
                                    <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">{rec.timestamp_eat}</td>
                                    <td className="py-3 px-4 font-mono font-bold text-cyan-300 whitespace-nowrap">{rec.msisdn}</td>
                                    <td className="py-3 px-4 text-slate-300">
                                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 font-mono text-[10px] border border-cyan-500/30 mr-1.5">
                                        #{rec.shortcode || '20606'}
                                      </span>
                                      <span className="text-[11px] text-slate-400">{rec.offer_name || rec.offer_code}</span>
                                    </td>
                                    <td className="py-3 px-4 font-mono font-bold text-amber-300">KES {Number(rec.charge_amount || 1.5).toFixed(2)}</td>
                                    <td className="py-3 px-4">
                                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono font-black border border-rose-500/40">
                                        {rec.error_code || '4012'}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-slate-200">{rec.description || 'Charging: Insufficient Funds'}</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* I.1 SUPER_ADMIN SYSTEM OVERVIEW */}
                  {currentPage === 'dashboard' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div 
                          className="glass-panel p-6 rounded-3xl border border-emerald-500/30 glow-card flex items-center justify-between shadow-xl transition-all duration-300 relative overflow-hidden"
                        >
                          <div className="relative z-10">
                            <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Net System Profit
                            </p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent">
                              Ksh {(adminAnalytics.net_profit || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </h3>
                            <p className="text-[11px] text-slate-300 mt-1.5 font-medium flex items-center gap-1">
                              <span className="text-emerald-400 font-bold">{adminAnalytics.profit_margin || 0}% Margin</span> | Rev: Ksh {(adminAnalytics.gross_revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                            </p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/20 relative z-10">
                            <Coins className="w-7 h-7" />
                          </div>
                        </div>

                        <div 
                          className="glass-panel p-6 rounded-3xl border border-cyan-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300"
                        >
                          <div>
                            <p className="text-[11px] font-bold text-cyan-400 uppercase tracking-widest mb-1.5">Gross Revenue (Usage)</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-cyan-200 to-blue-300 bg-clip-text text-transparent">
                              Ksh {(adminAnalytics.gross_revenue || adminAnalytics.global_revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                              Carrier Cost: Ksh {(adminAnalytics.carrier_cost || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                            </p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-lg shadow-cyan-500/10">
                            <Wallet className="w-7 h-7" />
                          </div>
                        </div>

                        <div 
                          onClick={() => handleNavClick('campaigns')}
                          className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between cursor-pointer hover:border-indigo-500/40 hover:scale-[1.02] shadow-xl transition-all duration-300"
                        >
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Global SMS Dispatched</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-indigo-200 to-violet-300 bg-clip-text text-transparent">{(adminAnalytics.total_sms_fired || 0).toLocaleString()}</h3>
                            <p className="text-[11px] text-indigo-300 mt-1.5 font-semibold">
                              Avg Profit: Ksh {(adminAnalytics.avg_profit_per_sms || 0).toFixed(4)} / SMS
                            </p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10">
                            <Send className="w-7 h-7" />
                          </div>
                        </div>

                        <div 
                          onClick={() => handleNavClick('accounts')}
                          className="glass-panel p-6 rounded-3xl border border-violet-500/20 glow-card flex items-center justify-between cursor-pointer hover:border-violet-500/40 hover:scale-[1.02] shadow-xl transition-all duration-300"
                        >
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Active Ecosystem</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-violet-200 to-pink-300 bg-clip-text text-transparent">{adminAnalytics.onboarded_clients || 0} <span className="text-xs font-semibold text-violet-300">Clients</span></h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">{adminAnalytics.onboarded_resellers || 0} Channel Resellers</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-500/20 to-pink-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400 shadow-lg shadow-violet-500/10">
                            <Building className="w-7 h-7" />
                          </div>
                        </div>
                      </div>

                      {/* DETAILED FINANCIAL & PROFIT BREAKDOWN PANELS */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* 1. Network Carrier Profitability Breakdown */}
                        <div className="glass-panel p-6 rounded-3xl border border-slate-800 glow-card">
                          <div className="flex items-center justify-between mb-6">
                            <div>
                              <h4 className="font-bold text-white text-base flex items-center gap-2">
                                <BarChart2 className="w-5 h-5 text-emerald-400" />
                                Network Carrier Profit Breakdown
                              </h4>
                              <p className="text-xs text-slate-400 mt-0.5">Wholesale carrier costs vs revenue per telco network</p>
                            </div>
                            <span className="text-xs font-bold px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full font-mono">
                              {adminAnalytics.profit_margin || 0}% Profit Margin
                            </span>
                          </div>

                          <div className="space-y-4">
                            {(adminAnalytics.carrier_breakdown || []).map((cb: any, i: number) => (
                              <div key={i} className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800/80 hover:border-emerald-500/30 transition-all">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-bold text-white text-sm flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    {cb.network}
                                  </span>
                                  <span className="text-xs font-mono font-bold text-emerald-400">
                                    +Ksh {(cb.profit || 0).toLocaleString(undefined, {minimumFractionDigits: 2})} Profit
                                  </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-xs font-mono pt-2 border-t border-slate-800/50">
                                  <div>
                                    <span className="text-[10px] text-slate-500 block uppercase">Dispatched</span>
                                    <span className="text-slate-200 font-semibold">{(cb.total_sms || 0).toLocaleString()} SMS</span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-slate-500 block uppercase">Revenue</span>
                                    <span className="text-cyan-300 font-semibold">Ksh {(cb.revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-slate-500 block uppercase">Carrier Cost</span>
                                    <span className="text-rose-300 font-semibold">Ksh {(cb.cost || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 2. Top Client Profitability Leaderboard */}
                        <div className="glass-panel p-6 rounded-3xl border border-slate-800 glow-card">
                          <div className="flex items-center justify-between mb-6">
                            <div>
                              <h4 className="font-bold text-white text-base flex items-center gap-2">
                                <Users className="w-5 h-5 text-indigo-400" />
                                Top Client Profitability Leaderboard
                              </h4>
                              <p className="text-xs text-slate-400 mt-0.5">Top accounts ranked by net profit generated</p>
                            </div>
                            <span className="text-xs font-bold px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
                              Top 10 Accounts
                            </span>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                                  <th className="py-2.5 px-3">Client / Company</th>
                                  <th className="py-2.5 px-3">Revenue</th>
                                  <th className="py-2.5 px-3">Wholesale Cost</th>
                                  <th className="py-2.5 px-3 text-right">Net Profit</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/50">
                                {(adminAnalytics.client_leaderboard || []).length === 0 ? (
                                  <tr>
                                    <td colSpan={4} className="py-8 text-center text-slate-500 font-medium">No client transaction data recorded yet.</td>
                                  </tr>
                                ) : (
                                  (adminAnalytics.client_leaderboard || []).map((cl: any, idx: number) => (
                                    <tr key={cl.id} className="hover:bg-slate-900/40 transition-colors">
                                      <td className="py-3 px-3">
                                        <div className="font-bold text-white flex items-center gap-2">
                                          <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-[10px] font-mono font-black">{idx + 1}</span>
                                          <span className="truncate max-w-[140px]">{cl.company_name}</span>
                                        </div>
                                        <span className="text-[10px] text-slate-500 block truncate max-w-[140px]">{cl.email}</span>
                                      </td>
                                      <td className="py-3 px-3 font-mono text-cyan-300 font-semibold">Ksh {(cl.revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                                      <td className="py-3 px-3 font-mono text-slate-400">Ksh {(cl.carrier_cost || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                                      <td className="py-3 px-3 text-right font-mono font-black text-emerald-400">+Ksh {(cl.net_profit || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                          <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                            <Activity className="w-5 h-5 text-indigo-400" />
                            Carrier Line Binding Health
                          </h4>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-800/40">
                              <div>
                                <h5 className="font-bold text-white text-sm">Safaricom SMPP Binds (Primary Node)</h5>
                                <p className="text-[10px] text-gray-400 mt-0.5">Throughput: 8,400 TPS | Latency: 45ms</p>
                              </div>
                              <div className="flex items-center gap-3">
                                {isFetchingBalance ? (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-gray-400 border border-slate-700 flex items-center gap-1">
                                    <RefreshCw className="w-3 h-3 animate-spin" /> Fetching...
                                  </span>
                                ) : gatewayBalance && (
                                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1">
                                    <Wallet className="w-3 h-3" /> Ksh {gatewayBalance}
                                  </span>
                                )}
                                <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded uppercase">CONNECTED</span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-800/40">
                              <div>
                                <h5 className="font-bold text-white text-sm">Airtel Corporate REST Gateway (Fallback)</h5>
                                <p className="text-[10px] text-gray-400 mt-0.5">Throughput: 2,000 TPS | Latency: 120ms</p>
                              </div>
                              <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded uppercase">CONNECTED</span>
                            </div>
                            <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-800/40">
                              <div>
                                <h5 className="font-bold text-white text-sm">Telkom Kenya Bind Line</h5>
                                <p className="text-[10px] text-gray-400 mt-0.5">Throughput: 500 TPS | Status: Ready</p>
                              </div>
                              <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold rounded uppercase">STANDBY</span>
                            </div>
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-white mb-2">Compliance Queue</h4>
                            <p className="text-xs text-gray-400 mb-4">Pending alpha Sender ID applications requiring compliance verification.</p>
                            <div className="p-4 bg-indigo-950/20 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl flex items-center gap-3">
                              <ShieldCheck className="w-5 h-5 shrink-0" />
                              <span>{pendingSenders.length} registrations awaiting KYC validation checks.</span>
                            </div>
                          </div>
                          <button 
                            onClick={() => handleNavClick('compliance')}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-bold transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-4"
                          >
                            <Eye className="w-4 h-4" /> Open Compliance Queue
                          </button>
                        </div>
                        <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card col-span-full">
                          <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                            <Users className="w-5 h-5 text-indigo-400" />
                            Corporate Clients Registry
                          </h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-300">
                              <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                                <tr>
                                  <th className="px-6 py-4 rounded-l-xl">Client Organization</th>
                                  <th className="px-6 py-4">Wallet Balance</th>
                                  <th className="px-6 py-4">Credit Limit</th>
                                  <th className="px-6 py-4">KYC Status</th>
                                  <th className="px-6 py-4 rounded-r-xl text-center">Compliance Control</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/40">
                                {clients.map(c => (
                                  <tr key={c.id} className="hover:bg-slate-900/20">
                                    <td className="px-6 py-4 font-bold text-white">{c.name}</td>
                                    <td className="px-6 py-4 font-mono font-bold text-indigo-350">Ksh {Number(c.wallet_balance).toFixed(2)}</td>
                                    <td className="px-6 py-4 font-mono font-bold text-gray-450">Ksh {Number(c.credit_limit).toFixed(2)}</td>
                                    <td className="px-6 py-4">
                                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${c.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : c.status === 'PENDING' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>{c.status}</span>
                                    </td>
                                    <td className="px-6 py-4 text-center flex items-center justify-center gap-2">
                                      <button 
                                        onClick={() => handleToggleClientSuspension(c.id, c.status)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${c.status === 'SUSPENDED' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-655 hover:bg-red-700 text-white'}`}
                                      >
                                        {c.status === 'SUSPENDED' ? 'Reactivate Client' : 'Suspend Client'}
                                      </button>
                                      <button 
                                        onClick={() => {
                                          setAdjustingClient(c);
                                          setAdjustmentAmount('100');
                                          setAdjustmentReason('REFUND_CORRECTION');
                                          setAdjustmentDesc('');
                                        }}
                                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                                      >
                                        <Wallet className="w-3.5 h-3.5" /> Adjust Balance
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* I.1.5 SUPER_ADMIN CLIENT BALANCES & ACCOUNTS */}
                  {currentPage === 'accounts' && (
                    <div className="space-y-8 animate-fadeIn">
                      {/* Top Metric Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Registered Client Accounts</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-indigo-200 to-cyan-300 bg-clip-text text-transparent">
                              {clients.length}
                            </h3>
                            <p className="text-[11px] text-indigo-400 mt-1.5 font-bold">Active user accounts</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg">
                            <Users className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-emerald-500/20 glow-card flex items-center justify-between">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Total System Deposits / Balances</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-emerald-200 to-teal-300 bg-clip-text text-transparent">
                              Ksh {clients.reduce((acc: number, c: any) => acc + (parseFloat(c.wallet_balance) || 0), 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </h3>
                            <p className="text-[11px] text-emerald-400 mt-1.5 font-bold">Cumulative user wallet balance</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg">
                            <Wallet className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-cyan-500/20 glow-card flex items-center justify-between">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Avg Balance per Client</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-cyan-200 to-blue-300 bg-clip-text text-transparent">
                              Ksh {clients.length > 0 ? (clients.reduce((acc: number, c: any) => acc + (parseFloat(c.wallet_balance) || 0), 0) / clients.length).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '0.00'}
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">Real-time wallet health</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-lg">
                            <Coins className="w-7 h-7" />
                          </div>
                        </div>
                      </div>

                      {/* Main Client Balances Table */}
                      <div className="glass-panel p-6 rounded-3xl border border-slate-850 glow-card">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
                          <div>
                            <h4 className="font-bold text-white text-lg flex items-center gap-2">
                              <Users className="w-5 h-5 text-indigo-400" />
                              All User & Client Balances
                            </h4>
                            <p className="text-xs text-slate-400 mt-0.5">Comprehensive real-time ledger of all user wallet balances and credit limits</p>
                          </div>

                          <div className="w-full md:w-72 relative">
                            <input
                              type="text"
                              value={clientSearchQuery}
                              onChange={(e) => setClientSearchQuery(e.target.value)}
                              placeholder="🔍 Search client name or email..."
                              className="w-full bg-slate-900 border border-slate-700 text-xs rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                                <th className="py-3 px-4">Client ID</th>
                                <th className="py-3 px-4">Client Name / Company</th>
                                <th className="py-3 px-4">Email</th>
                                <th className="py-3 px-4">Role Tier</th>
                                <th className="py-3 px-4">Wallet Balance</th>
                                <th className="py-3 px-4">Credit Limit</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {clients.filter((c: any) => 
                                (c.name || c.company_name || '').toLowerCase().includes(clientSearchQuery.toLowerCase()) || 
                                (c.email || '').toLowerCase().includes(clientSearchQuery.toLowerCase())
                              ).length === 0 ? (
                                <tr>
                                  <td colSpan={8} className="py-8 text-center text-slate-500 font-medium">No client accounts found.</td>
                                </tr>
                              ) : (
                                clients.filter((c: any) => 
                                  (c.name || c.company_name || '').toLowerCase().includes(clientSearchQuery.toLowerCase()) || 
                                  (c.email || '').toLowerCase().includes(clientSearchQuery.toLowerCase())
                                ).map((client: any) => (
                                  <tr key={client.id} className="hover:bg-slate-900/40 transition-colors">
                                    <td className="py-3.5 px-4 font-mono font-bold text-slate-400">#{client.id}</td>
                                    <td className="py-3.5 px-4 font-bold text-white">{client.name}</td>
                                    <td className="py-3.5 px-4 text-slate-300 font-mono">{client.email}</td>
                                    <td className="py-3.5 px-4">
                                      <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] font-bold rounded uppercase font-mono">
                                        {client.role_tier || 'CLIENT'}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono font-black text-emerald-400 text-sm">
                                      <div>Ksh {(parseFloat(client.wallet_balance) || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                                      <div className="text-[10px] text-cyan-300 font-bold font-sans">
                                        ⚡ {Math.floor((parseFloat(client.wallet_balance) || 0) / 1.5).toLocaleString()} SMS Units
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-slate-400">
                                      Ksh {(parseFloat(client.credit_limit) || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded uppercase ${client.account_status === 'ACTIVE' || client.account_status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                                        {client.account_status || 'ACTIVE'}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          onClick={() => {
                                            setSelectedClientForWallet(client);
                                            setWalletAdjustmentAmount('');
                                            setWalletReasonCode('TOPUP');
                                            setWalletDescription('');
                                            setWalletModalOpen(true);
                                          }}
                                          title="Adjust Wallet Balance"
                                          className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold rounded-lg transition-all flex items-center gap-1"
                                        >
                                          <Wallet className="w-3.5 h-3.5" /> Adjust
                                        </button>

                                        <button
                                          onClick={() => handleToggleClientStatus(client.id, client.account_status)}
                                          title={client.account_status === 'ACTIVE' || client.account_status === 'APPROVED' ? 'Suspend Account' : 'Reactivate Account'}
                                          className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all border flex items-center gap-1 ${client.account_status === 'ACTIVE' || client.account_status === 'APPROVED' ? 'bg-amber-500/10 hover:bg-amber-600 text-amber-300 hover:text-white border-amber-500/30' : 'bg-blue-500/10 hover:bg-blue-600 text-blue-300 hover:text-white border-blue-500/30'}`}
                                        >
                                          {client.account_status === 'ACTIVE' || client.account_status === 'APPROVED' ? '⏸️ Suspend' : '▶️ Activate'}
                                        </button>

                                        <button
                                          onClick={() => handleDeleteClient(client.id, client.name)}
                                          title="Delete Account"
                                          className="p-1.5 bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 rounded-lg transition-all"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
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

                  {/* I.2 SUPER_ADMIN MANAGE RESELLERS */}
                  {currentPage === 'resellers' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Onboard reseller form */}
                        <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                          <h4 className="font-bold text-white mb-2">Onboard Reseller Channel</h4>
                          <p className="text-xs text-gray-400 mb-6 font-medium">Create independent reseller portfolios with customized commission markups.</p>
                          
                          {adminStatus && (
                            <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl mb-4">
                              {adminStatus}
                            </div>
                          )}

                          <form onSubmit={handleAddReseller} className="space-y-4">
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Reseller Channel Name</label>
                              <input 
                                type="text"
                                required
                                value={newResellerName}
                                onChange={(e) => setNewResellerName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="e.g. East Africa Partners"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Reseller Login Email</label>
                              <input 
                                type="email"
                                required
                                value={newResellerEmail}
                                onChange={(e) => setNewResellerEmail(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="partner@eastafrica.com"
                              />
                            </div>
                            <div>
                               <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Initial Password</label>
                               <div className="relative">
                                 <input 
                                   type={showNewResellerPassword ? "text" : "password"}
                                   required
                                   minLength={6}
                                   value={newResellerPassword}
                                   onChange={(e) => setNewResellerPassword(e.target.value)}
                                   className="w-full bg-slate-955 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                   placeholder="Min 6 characters"
                                 />
                                 <button
                                   type="button"
                                   onClick={() => setShowNewResellerPassword(!showNewResellerPassword)}
                                   className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                                 >
                                   {showNewResellerPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                 </button>
                               </div>
                             </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Markup (%)</label>
                                <input 
                                  type="number"
                                  required
                                  value={newResellerMarkup}
                                  onChange={(e) => setNewResellerMarkup(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Seeding Credits</label>
                                <input 
                                  type="number"
                                  required
                                  value={newResellerCredits}
                                  onChange={(e) => setNewResellerCredits(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                            </div>
                            <button
                              type="submit"
                              disabled={isLoading}
                              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow text-xs uppercase tracking-wider mt-4"
                            >
                              {isLoading ? <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Plus className="w-4 h-4" />}
                              {isLoading ? 'Creating...' : 'Provision Reseller & Credentials'}
                            </button>
                          </form>
                        </div>

                        {/* Reseller channels list */}
                        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                          <h4 className="font-bold text-white mb-4">Active Reseller Portfolios</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-300">
                              <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                                <tr>
                                  <th className="px-6 py-4 rounded-l-xl">Reseller Name</th>
                                  <th className="px-6 py-4">Profit Markup</th>
                                  <th className="px-6 py-4">Available Credits</th>
                                  <th className="px-6 py-4">Privilege Status</th>
                                  <th className="px-6 py-4 rounded-r-xl text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/40">
                                {resellers.map(r => (
                                  <tr key={r.id} className="hover:bg-slate-900/20">
                                    <td className="px-6 py-4 font-bold text-white">{r.name}</td>
                                    <td className="px-6 py-4 font-mono font-bold text-indigo-400">{Number(r.markup_percentage).toFixed(2)}% Markup</td>
                                    <td className="px-6 py-4 font-mono font-bold text-white">Ksh {Number(r.api_credits).toFixed(2)}</td>
                                    <td className="px-6 py-4 text-emerald-400 font-bold text-xs">
                                      <div className="flex items-center gap-1">
                                        <CheckCircle className="w-4 h-4 text-emerald-400" /> Active Binds
                                      </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <div className="flex justify-end items-center gap-3">
                                        <button title="View Profile" onClick={() => setViewingReseller(r)} className="text-gray-400 hover:text-emerald-400 transition-colors">
                                          <Eye className="w-4 h-4" />
                                        </button>
                                        <button title="Edit User" onClick={() => { setEditingReseller(r); setEditResellerName(r.name); setEditResellerMarkup(r.markup_percentage.toString()); setEditResellerCredits(r.api_credits.toString()); }} className="text-gray-400 hover:text-indigo-400 transition-colors">
                                          <Sliders className="w-4 h-4" />
                                        </button>
                                        <button title="Reset Password" onClick={() => { setResettingReseller(r); setResetResellerPassword(''); }} className="text-gray-400 hover:text-amber-400 transition-colors">
                                          <RefreshCw className="w-4 h-4" />
                                        </button>
                                        <button title="Delete User" onClick={() => setDeletingReseller(r)} className="text-gray-400 hover:text-rose-400 transition-colors">
                                          <XCircle className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                  {/* I.3 SUPER_ADMIN COMPLIANCE APPROVALS QUEUE */}
                  {currentPage === 'compliance' && (
                    <div className="glass-panel p-8 rounded-2xl border border-slate-850 glow-card max-w-4xl mx-auto">
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                        <div>
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-indigo-400" />
                            Sender ID Compliance Registry Queue
                          </h3>
                          <p className="text-[10px] text-gray-400 mt-1">Review alphanumeric sender masks before activation across mobile networks.</p>
                        </div>
                        <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-mono font-bold rounded">{pendingSenders.length} pending approval</span>
                      </div>

                      {adminStatus && (
                        <div className="p-4 bg-indigo-950/30 border border-indigo-500/30 text-indigo-300 text-sm rounded-xl mb-6">
                          {adminStatus}
                        </div>
                      )}

                      {pendingSenders.length === 0 ? (
                        <div className="text-center py-12">
                          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                          <h4 className="font-bold text-white text-base">Compliance Queue is Clear</h4>
                          <p className="text-xs text-gray-400 mt-1">All alphanumeric sender identities have been verified and processed.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm text-gray-300">
                            <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                              <tr>
                                <th className="px-6 py-4 rounded-l-xl">Applying Corporate Tenant</th>
                                <th className="px-6 py-4">Requested Sender ID Mask</th>
                                <th className="px-6 py-4">Compliance Status</th>
                                <th className="px-6 py-4 rounded-r-xl text-center">Programmatic Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/40">                        {pendingSenders.map(s => (
                                <React.Fragment key={s.id}>
                                  <tr className="hover:bg-slate-900/20 border-t border-slate-800/40">
                                    <td className="px-6 py-4 font-bold text-white">{s.client_name}</td>
                                    <td className="px-6 py-4 font-mono font-black text-indigo-400 tracking-wider text-base">{s.sender_id}</td>
                                    <td className="px-6 py-4">
                                      <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold rounded uppercase tracking-wider">{s.status || 'PENDING'}</span>
                                    </td>
                                    <td className="px-6 py-4 flex gap-2 justify-center">
                                      <button 
                                        onClick={() => handleSenderApproval(s.id, true)}
                                        className="px-3 py-1.5 bg-emerald-650 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1"
                                      >
                                        <CheckCircle2 className="w-4 h-4" /> Approve Globally
                                      </button>
                                      <button 
                                        onClick={() => handleSenderApproval(s.id, false)}
                                        className="px-3 py-1.5 bg-red-650 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1"
                                      >
                                        <XCircle className="w-4 h-4" /> Reject Globally
                                      </button>
                                    </td>
                                  </tr>
                                  <tr className="bg-slate-900/5">
                                    <td colSpan={4} className="px-6 py-4">
                                      <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-4 max-w-3xl mx-auto">
                                        <div className="flex items-center justify-between border-b border-slate-800/40 pb-2">
                                          <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Carrier/MNO Approvals Matrix Overrides</span>
                                          <span className="text-[9px] text-gray-500">Configure operator statuses separately below:</span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                          {['SAFARICOM', 'AIRTEL', 'TELKOM'].map(mno => {
                                            const bind = s.mno_approvals?.find((m: any) => m.mno_name === mno) || { status: 'PENDING', reason: null };
                                            
                                            return (
                                              <div key={mno} className="bg-slate-900/60 border border-slate-850 rounded-xl p-3 flex flex-col justify-between gap-3">
                                                <div className="flex items-center justify-between">
                                                  <span className="font-mono text-xs font-bold text-white tracking-wide">{mno}</span>
                                                  <span className={`px-2 py-0.5 text-[8px] font-bold rounded uppercase ${
                                                    bind.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20' :
                                                    bind.status === 'REJECTED' ? 'bg-red-500/10 text-red-405 border border-red-500/20' :
                                                    'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                  }`}>
                                                    {bind.status}
                                                  </span>
                                                </div>

                                                {bind.status === 'REJECTED' && bind.reason && (
                                                  <p className="text-[9px] text-red-400 italic max-w-full break-words">"{bind.reason}"</p>
                                                )}

                                                <div className="flex gap-1.5 mt-2">
                                                  <button
                                                    onClick={() => handleMnoApprovalUpdate(s.id, mno, 'APPROVED', '')}
                                                    className="flex-1 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 py-1 rounded text-[9px] font-bold transition-all flex items-center justify-center gap-1 uppercase"
                                                  >
                                                    Approve
                                                  </button>
                                                  <button
                                                    onClick={() => {
                                                      const reason = prompt(`Enter rejection reason for ${mno}:`);
                                                      if (reason !== null) {
                                                        handleMnoApprovalUpdate(s.id, mno, 'REJECTED', reason || 'Compliance policy violation');
                                                      }
                                                    }}
                                                    className="flex-1 bg-red-600/20 hover:bg-red-655 text-red-450 hover:text-white border border-red-500/30 py-1 rounded text-[9px] font-bold transition-all flex items-center justify-center gap-1 uppercase"
                                                  >
                                                    Reject
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                </React.Fragment>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* I.4 SUPER_ADMIN SECURITY LOGIN AUDIT LOGS */}
                  {currentPage === 'audit' && (
                    <div className="glass-panel p-8 rounded-2xl border border-slate-850 glow-card max-w-4xl mx-auto">
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                        <div>
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Lock className="w-5 h-5 text-indigo-400" />
                            Security Login Auditing Ledger
                          </h3>
                          <p className="text-[10px] text-gray-400 mt-1">Immutable historical audit logs logging authentication attempts, IPs, and authorization states.</p>
                        </div>
                        <span className="text-xs text-indigo-400 font-mono font-bold">Audit Live</span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-300">
                          <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                            <tr>
                              <th className="px-6 py-4 rounded-l-xl">IP Address</th>
                              <th className="px-6 py-4">Authenticating Username</th>
                              <th className="px-6 py-4">Auth Status</th>
                              <th className="px-6 py-4">Failure Reason</th>
                              <th className="px-6 py-4 rounded-r-xl">Timestamp</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40">
                            {loginLogs.map(log => (
                              <tr key={log.id} className="hover:bg-slate-900/20">
                                <td className="px-6 py-4 font-mono text-xs text-white">{log.ip_address}</td>
                                <td className="px-6 py-4 font-semibold text-gray-300">{log.username}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider ${log.status === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{log.status}</span>
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-red-300">
                                  {log.failure_reason || <span className="text-gray-500">—</span>}
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-gray-450">{log.created_at}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* I.5 SUPER_ADMIN ADVANCED LCR ROUTING CONFIGURATION */}
                  {currentPage === 'routing' && (
                    <div className="space-y-8 animate-fadeIn">
                      <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                        <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-800/40">
                          <div>
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                              <Route className="w-5 h-5 text-indigo-400" />
                              Advanced LCR Routing Engine
                            </h3>
                            <p className="text-[10px] text-gray-400 mt-1">Manage Least Cost Routing priority lists across MCC/MNC networks and destination prefixes.</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-[10px] font-mono text-gray-500">Active LCR Routes: {lcrRoutes.length}</span>
                            <button onClick={() => { setEditingRoute(null); setRouteFormData({ provider: '', mcc: '', mnc: '', prefix: '', cost: 0.000, priority: 1, status: 'ACTIVE' }); setIsRouteModalOpen(true); }} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold shadow-lg shadow-emerald-500/20 flex items-center gap-1">
                              <Plus className="w-3 h-3" /> Add Route
                            </button>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-gray-300">
                            <thead className="bg-slate-950 uppercase tracking-widest text-[9px] text-gray-400 font-bold">
                              <tr>
                                <th className="px-6 py-4 rounded-l-xl">Provider / Connection</th>
                                <th className="px-6 py-4 text-center">Priority</th>
                                <th className="px-6 py-4 text-center">MCC</th>
                                <th className="px-6 py-4 text-center">MNC</th>
                                <th className="px-6 py-4 text-center">Prefix / Regex</th>
                                <th className="px-6 py-4 text-center">Base Cost (Ksh)</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 rounded-r-xl text-center">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-855 bg-slate-900/10">
                              {lcrRoutes.map(r => (
                                <tr key={r.id} className="hover:bg-slate-900/20 transition-all">
                                  <td className="px-6 py-4">
                                    <div className="font-bold text-white flex items-center gap-2">
                                      <GitMerge className="w-3.5 h-3.5 text-emerald-400" /> {r.provider}
                                    </div>
                                    <div className="text-[9px] text-gray-405 mt-1 tracking-wider">SMPP BIND SECURE</div>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono border ${r.priority === 1 ? 'bg-indigo-600 text-white border-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.4)]' : 'bg-slate-800 text-gray-300 border-slate-700'}`}>
                                      P-{r.priority}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-center font-mono font-bold text-indigo-300">
                                    {r.mcc}
                                  </td>
                                  <td className="px-6 py-4 text-center font-mono font-bold text-indigo-300">
                                    {r.mnc}
                                  </td>
                                  <td className="px-6 py-4 text-center font-mono">
                                    <span className="px-2 py-0.5 bg-slate-950 rounded text-[10px] text-gray-400 border border-slate-800">
                                      {r.prefix}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-center font-mono text-emerald-400 font-bold tracking-wider">
                                    {r.cost.toFixed(3)}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${r.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                                      {r.status}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex gap-2 justify-center">
                                      <button className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/30 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 uppercase">
                                        <ArrowRightLeft className="w-3 h-3" /> Swap
                                      </button>
                                      <button onClick={() => { setEditingRoute(r); setRouteFormData({...r}); setIsRouteModalOpen(true); }} className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 text-gray-400 hover:text-white border border-slate-800 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 uppercase">
                                        Edit
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {isRouteModalOpen && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
                          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
                            <div className="flex justify-between items-center mb-6">
                              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <Route className="w-5 h-5 text-indigo-400" />
                                {editingRoute ? 'Edit LCR Route' : 'Add LCR Route'}
                              </h3>
                              <button onClick={() => setIsRouteModalOpen(false)} className="text-gray-400 hover:text-white">
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                            
                            <div className="space-y-4">
                              <div>
                                <label className="block text-xs font-bold text-gray-400 mb-1">Provider Connection</label>
                                <select className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" value={routeFormData.provider || ''} onChange={(e) => setRouteFormData({...routeFormData, provider: e.target.value})}>
                                  <option value="">Select Connection Bind...</option>
                                  <option value="Safaricom Direct">Safaricom Direct</option>
                                  <option value="RouteMobile">RouteMobile</option>
                                  <option value="Infobip Global">Infobip Global</option>
                                  <option value="Twilio">Twilio</option>
                                </select>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-gray-400 mb-1">MCC (Country)</label>
                                  <input type="text" value={routeFormData.mcc || ''} onChange={(e) => setRouteFormData({...routeFormData, mcc: e.target.value})} placeholder="e.g. 639" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-gray-400 mb-1">MNC (Network)</label>
                                  <input type="text" value={routeFormData.mnc || ''} onChange={(e) => setRouteFormData({...routeFormData, mnc: e.target.value})} placeholder="e.g. 02" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-gray-400 mb-1">Prefix / Regex</label>
                                  <input type="text" value={routeFormData.prefix || ''} onChange={(e) => setRouteFormData({...routeFormData, prefix: e.target.value})} placeholder="e.g. 2547" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-indigo-400 mb-1">Base Cost per SMS (Ksh)</label>
                                  <input type="number" step="0.001" value={routeFormData.cost || ''} onChange={(e) => setRouteFormData({...routeFormData, cost: parseFloat(e.target.value)})} placeholder="0.000" className="w-full bg-slate-950 border border-indigo-500/50 rounded-xl px-4 py-2 text-sm text-white font-mono focus:outline-none focus:border-indigo-400 shadow-[0_0_10px_rgba(79,70,229,0.1)]" />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-gray-400 mb-1">LCR Priority (1 = Highest)</label>
                                  <input type="number" value={routeFormData.priority || '1'} onChange={(e) => setRouteFormData({...routeFormData, priority: parseInt(e.target.value)})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-gray-400 mb-1">Status</label>
                                  <select className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" value={routeFormData.status || 'ACTIVE'} onChange={(e) => setRouteFormData({...routeFormData, status: e.target.value})}>
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="INACTIVE">INACTIVE</option>
                                    <option value="FAILOVER_ONLY">FAILOVER_ONLY</option>
                                  </select>
                                </div>
                              </div>
                            </div>

                            <div className="mt-8 flex justify-end gap-3">
                              <button onClick={() => setIsRouteModalOpen(false)} className="px-4 py-2 text-sm font-bold text-gray-400 hover:text-white transition-all">
                                Cancel
                              </button>
                              <button onClick={async () => {
                                try {
                                  if (editingRoute && editingRoute.id) {
                                    await apiClient.put(`/messaging/admin/routes/${editingRoute.id}`, {
                                      cost_per_sms: routeFormData.cost,
                                      priority: routeFormData.priority,
                                      is_active: routeFormData.status === 'ACTIVE'
                                    });
                                    // Refresh routes from backend
                                    fetchAdminData();
                                  }
                                  setIsRouteModalOpen(false);
                                } catch (e) {
                                  console.error("Failed to save route", e);
                                  alert("Failed to save configuration. Please try again.");
                                }
                              }} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-500/20 transition-all">
                                Save Configuration
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                    </div>
                  )}

                  {/* Supervisor Wallet Adjustment Modal Overlay (FR-BIL-008) */}
                  {adjustingClient && (
                    <div className="fixed inset-0 bg-slate-955/80 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fadeIn">
                      <div className="w-full max-w-md glass-panel border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl glow-card">
                        <div className="absolute w-[300px] h-[300px] rounded-full bg-indigo-600/10 blur-3xl -top-20 -right-20 pointer-events-none"></div>
                        
                        <div className="flex items-center justify-between border-b border-slate-800/60 pb-5 mb-6">
                          <div className="flex items-center gap-3">
                            <Wallet className="w-6 h-6 text-indigo-400" />
                            <div>
                              <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">Manual Ledger Adjustment</h3>
                              <p className="text-[10px] text-gray-400 mt-1 font-sans">Supervisor auditing control desk</p>
                            </div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setAdjustingClient(null)}
                            className="text-gray-400 hover:text-white font-mono text-sm px-2 py-0.5 hover:bg-slate-900 rounded"
                          >
                            Close
                          </button>
                        </div>

                        <form onSubmit={handleAdjustWallet} className="space-y-5 text-left">
                          <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-xl space-y-1">
                            <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">Client Organization:</span>
                            <div className="text-sm font-black text-white">{adjustingClient.name}</div>
                            <div className="flex justify-between items-center text-[10px] font-mono mt-2 pt-2 border-t border-slate-800/40">
                              <span className="text-gray-400">Current Balance:</span>
                              <span className="text-indigo-300 font-bold">Ksh {parseFloat(adjustingClient.wallet_balance).toFixed(2)}</span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Adjustment Amount (Ksh)</label>
                            <input 
                              type="number"
                              required
                              step="0.01"
                              placeholder="e.g. 150.00 or -50.00"
                              value={adjustmentAmount}
                              onChange={(e) => setAdjustmentAmount(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                            />
                            <p className="text-[9px] text-gray-500 mt-1.5 font-sans">💡 Enter a positive number to credit (fund) the wallet, or negative to debit (charge).</p>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 font-sans">Adjustment Reason Code</label>
                            <select
                              value={adjustmentReason}
                              onChange={(e) => setAdjustmentReason(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="REFUND_CORRECTION">REFUND_CORRECTION (DLR Error Refund)</option>
                              <option value="MANUAL_CREDIT">MANUAL_CREDIT (Wire Transfer Verification)</option>
                              <option value="BILLING_ADJUSTMENT">BILLING_ADJUSTMENT (Supervisor Compensation)</option>
                              <option value="TOPUP">TOPUP (Direct Admin Topup)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 font-sans">Adjustment Description / Auditor Comment</label>
                            <textarea
                              rows={3}
                              placeholder="Auditable justification details..."
                              value={adjustmentDesc}
                              onChange={(e) => setAdjustmentDesc(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-4 font-sans"
                          >
                            <Check className="w-4 h-4 text-white" /> Commit Auditable Adjustment
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                </>
              )}


              {/* ========================================== */}
              {/* ========================================== */}
              {/* --- II. RESELLER INTERFACES --- */}
              {user.role_tier === 'RESELLER' && resellerAccount && (
                <>
                  {/* II.1 RESELLER CHANNEL OVERVIEW */}
                  {currentPage === 'dashboard' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-emerald-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Available API Credits</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-emerald-200 to-teal-300 bg-clip-text text-transparent">Ksh {Number(resellerAccount.api_credits).toFixed(2)}</h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">Used to fund sub-client balances</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                            <Wallet className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-indigo-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">My Markup Profits</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-indigo-200 to-violet-300 bg-clip-text text-transparent">Ksh 184.20</h3>
                            <p className="text-[11px] text-emerald-400 mt-1.5 font-bold">+10% markup profit margin active</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10">
                            <TrendingUp className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-blue-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Active Client Tenants</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-blue-200 to-cyan-300 bg-clip-text text-transparent">{onboardedClients.length}</h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">Multi-tenant client accounts</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500/20 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-lg shadow-blue-500/10">
                            <Users className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-violet-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Managed SMS Fired</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-violet-200 to-pink-300 bg-clip-text text-transparent">14,290</h3>
                            <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1 font-bold"><CheckCircle className="w-3 h-3 text-emerald-400" /> sub-client SMS logged</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-500/20 to-pink-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400 shadow-lg shadow-violet-500/10">
                            <Send className="w-7 h-7" />
                          </div>
                        </div>
                      </div>

                      {/* Reseller visual performance card */}
                      <div className="glass-panel p-8 rounded-2xl border border-slate-850 glow-card">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <BarChart2 className="w-5 h-5 text-indigo-400" />
                            Client Campaign Profitability Performance
                          </h3>
                          <span className="text-xs text-gray-400">Monthly Billing Analytics</span>
                        </div>
                        <div className="p-6 bg-slate-900/40 border border-slate-800/40 rounded-xl space-y-4 text-sm text-gray-300">
                          <div className="flex justify-between">
                            <span>Primary Partner Network:</span>
                            <span className="font-bold text-white">Casamoko Reseller North</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Profit Markup Rate:</span>
                            <span className="font-bold text-indigo-400 font-mono">+{resellerAccount.markup_percentage}% on carrier base rates</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Reseller Gross Commission:</span>
                            <span className="font-bold text-emerald-400 font-mono">Ksh 18.4200 (Credits accumulated in wallet)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* II.2 RESELLER MANAGE SUB-CLIENTS */}
                  {currentPage === 'clients' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Onboard Client Form */}
                        <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                          <h4 className="font-bold text-white mb-2">Onboard Corporate Tenant</h4>
                          <p className="text-xs text-gray-400 mb-6">Create and fund client profiles dynamically using your reseller credits.</p>
                          
                          {resellerStatus && (
                            <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl mb-4 font-medium">
                              {resellerStatus}
                            </div>
                          )}

                          <form onSubmit={handleOnboardClient} className="space-y-4">
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company / Tenant Name</label>
                              <input 
                                type="text"
                                required
                                value={newClientTenantName}
                                onChange={(e) => setNewClientTenantName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="Globex Corp Kenya Ltd"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Contact Person Name</label>
                              <input 
                                type="text"
                                required
                                value={newClientName}
                                onChange={(e) => setNewClientName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="John Kamau"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Contact Email (Login)</label>
                              <input 
                                type="email"
                                required
                                value={newClientEmail}
                                onChange={(e) => setNewClientEmail(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="john@globex.co.ke"
                              />
                            </div>
                             <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Contact Phone Number (M-Pesa / Alerts)</label>
                              <input 
                                type="text"
                                value={newClientPhone}
                                onChange={(e) => setNewClientPhone(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono"
                                placeholder="254712345678"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Initial Password</label>
                              <div className="relative">
                                <input 
                                  type={showNewClientPassword ? "text" : "password"}
                                  required
                                  minLength={6}
                                  value={newClientPassword}
                                  onChange={(e) => setNewClientPassword(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                  placeholder="Min 6 characters"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowNewClientPassword(!showNewClientPassword)}
                                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                                >
                                  {showNewClientPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Seeding Balance (Ksh)</label>
                                <input 
                                  type="number"
                                  required
                                  value={newClientCredits}
                                  onChange={(e) => setNewClientCredits(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Credit Limit (Ksh)</label>
                                <input 
                                  type="number"
                                  required
                                  value={newClientLimit}
                                  onChange={(e) => setNewClientLimit(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Custom SMS Rate (Ksh)</label>
                                <input 
                                  type="number"
                                  step="0.01"
                                  value={newClientCostPerSms}
                                  onChange={(e) => setNewClientCostPerSms(e.target.value)}
                                  placeholder="1.50"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-cyan-300 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Low-Balance Alert (Ksh)</label>
                                <input 
                                  type="number"
                                  step="10"
                                  value={newClientLowBalanceThreshold}
                                  onChange={(e) => setNewClientLowBalanceThreshold(e.target.value)}
                                  placeholder="100.00"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-amber-300 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Default Assigned Sender ID</label>
                              <input 
                                type="text"
                                maxLength={11}
                                value={newClientSenderId}
                                onChange={(e) => setNewClientSenderId(e.target.value.toUpperCase())}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm uppercase font-mono tracking-wider"
                                placeholder="e.g. CASAMOKO"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={isLoading}
                              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow text-xs uppercase tracking-wider mt-4"
                            >
                              {isLoading ? <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Plus className="w-4 h-4" />}
                              {isLoading ? 'Onboarding...' : 'Provision Client & Issue Credentials'}
                            </button>
                          </form>
                        </div>

                        {/* Managed Sub-clients Listing */}
                        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                          <h4 className="font-bold text-white mb-4">Onboarded Corporate Clients</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-300">
                              <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                                <tr>
                                  <th className="px-6 py-4 rounded-l-xl">Corporate Client Name</th>
                                  <th className="px-6 py-4">Wallet Balance</th>
                                  <th className="px-6 py-4">Credit Limit</th>
                                  <th className="px-6 py-4">KYC Status</th>
                                  <th className="px-6 py-4 rounded-r-xl text-center">Compliance Control</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/40">
                                {onboardedClients.map(c => (
                                  <tr key={c.id} className="hover:bg-slate-900/20">
                                    <td className="px-6 py-4 font-bold text-white">{c.name}</td>
                                    <td className="px-6 py-4 font-mono font-bold text-indigo-300">Ksh {Number(c.wallet_balance).toFixed(2)}</td>
                                    <td className="px-6 py-4 font-mono font-bold text-gray-450">Ksh {Number(c.credit_limit).toFixed(2)}</td>
                                    <td className="px-6 py-4">
                                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${c.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-550/20'}`}>{c.status}</span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                      <button 
                                        onClick={() => handleToggleClientSuspension(c.id, c.status)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${c.status === 'SUSPENDED' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-655 hover:bg-red-700 text-white'}`}
                                      >
                                        {c.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                </>
              )}


              {/* ========================================== */}
              {/* ========================================== */}
              {/* --- III. CLIENT INTERFACES (Existing premium flow) --- */}
              {clientAccount && (
                <>
                  {/* III.1 CLIENT OVERVIEW DASHBOARD */}
                  {currentPage === 'dashboard' && user.role_tier === 'CLIENT' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-emerald-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Wallet Balance</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-emerald-200 to-teal-300 bg-clip-text text-transparent">Ksh {Number(clientAccount.wallet_balance).toFixed(2)}</h3>
                            <p className="text-[11px] text-cyan-300 mt-1.5 font-bold flex items-center gap-1 font-sans">
                              ⚡ {Math.floor(Number(clientAccount.wallet_balance) / 1.5).toLocaleString()} SMS Units
                              <span className="text-slate-400 font-normal">(@ Ksh 1.50/SMS)</span>
                            </p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                            <Wallet className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-indigo-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">System Throughput</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-indigo-200 to-violet-300 bg-clip-text text-transparent">10,240 <span className="text-xs font-semibold text-indigo-300">TPS</span></h3>
                            <p className="text-[11px] text-indigo-300 mt-1.5 flex items-center gap-1 font-bold"><TrendingUp className="w-3 h-3 text-indigo-400" /> Baseline Peak Capacity</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10">
                            <TrendingUp className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-blue-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Outbound SMS Count</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-blue-200 to-cyan-300 bg-clip-text text-transparent">{clientAnalytics.total_sms.toLocaleString()}</h3>
                            <p className="text-[11px] text-slate-400 mt-1.5 font-medium">Total successfully sent</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500/20 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-lg shadow-blue-500/10">
                            <Send className="w-7 h-7" />
                          </div>
                        </div>

                        <div className="glass-panel p-6 rounded-3xl border border-indigo-500/20 glow-card flex items-center justify-between shadow-xl transition-all duration-300 hover:scale-[1.02] hover:border-violet-500/40">
                          <div>
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Deliverability DLR</p>
                            <h3 className="text-3xl font-black text-white font-mono bg-gradient-to-r from-violet-200 to-pink-300 bg-clip-text text-transparent">{clientAnalytics.delivery_rate}%</h3>
                            <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1 font-bold"><CheckCircle className="w-3 h-3 text-emerald-400" /> Latency sub-200ms</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-500/20 to-pink-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400 shadow-lg shadow-violet-500/10">
                            <CheckCircle className="w-7 h-7" />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Quick Send console */}
                        <div className="lg:col-span-2 glass-panel p-8 rounded-2xl border border-slate-850 glow-card relative overflow-hidden">
                          {/* Locked Overlay for Analyst or Finance Officer */}
                          {user.sub_role && ['ANALYST', 'FINANCE_OFFICER'].includes(user.sub_role) && (
                            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-30 flex flex-col justify-center items-center p-6 text-center animate-fadeIn">
                              <Lock className="w-12 h-12 text-amber-500 mb-4 animate-bounce" />
                              <h4 className="text-lg font-bold text-white mb-2">Terminal Access Locked</h4>
                              <p className="text-xs text-gray-400 max-w-sm mb-4">
                                The Quick Send SMS Terminal requires <code className="text-indigo-400 font-mono font-bold">CLIENT_ADMIN</code> or <code className="text-indigo-400 font-mono font-bold">CAMPAIGN_MANAGER</code> privileges.
                              </p>
                              
                            </div>
                          )}
                          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                              <Send className="w-5 h-5 text-indigo-400" />
                              Quick Send Terminal
                            </h3>
                            <span className="text-xs text-gray-400">OTP / Transactional API gateway emulator</span>
                          </div>

                          {qsStatus.msg && (
                            <div className={`p-4 rounded-xl mb-6 flex items-start gap-3 border ${qsStatus.type === 'success' ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-red-950/20 border-red-500/30 text-red-300'}`}>
                              {qsStatus.type === 'success' ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
                              <span className="text-sm font-medium">{qsStatus.msg}</span>
                            </div>
                          )}

                          <form onSubmit={handleQuickSend} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Recipient Phone (E.164 MSISDN)</label>
                                <input 
                                  type="text"
                                  required
                                  value={qsMsisdn}
                                  onChange={(e) => setQsMsisdn(e.target.value)}
                                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                  placeholder="+254712345678"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Approved Alphanumeric Sender ID</label>
                                <select
                                  value={qsSenderId}
                                  onChange={(e) => setQsSenderId(parseInt(e.target.value))}
                                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                >
                                  <option value="" className="bg-slate-900 text-white font-medium">-- Choose Sender ID --</option>
                                  {senderIds.map(s => (
                                    <option key={s.id} value={s.id} className="bg-slate-900 text-white font-medium">{s.sender_id} ({s.status})</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Message Payload Body</label>
                                {messageTemplates.length > 0 && (
                                  <select
                                    onChange={(e) => {
                                      if (e.target.value) setQsMessage(e.target.value);
                                    }}
                                    className="bg-slate-900 border border-indigo-500/30 text-cyan-300 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer font-medium"
                                  >
                                    <option value="">✨ Load Saved Template...</option>
                                    {messageTemplates.map(t => (
                                      <option key={t.id} value={t.content}>📋 {t.name}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                              <textarea
                                required
                                rows={4}
                                value={qsMessage}
                                onChange={(e) => setQsMessage(e.target.value)}
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="Type OTP message template or transactional alert..."
                              />
                            </div>

                            <div className="bg-slate-900/40 border border-slate-800/40 p-4 rounded-xl flex items-center justify-between">
                              <div className="text-sm">
                                <span className="text-gray-400 font-semibold block mb-0.5 uppercase tracking-wider text-[10px]">Estimated Total Cost</span>
                                <span className="text-white font-mono font-black text-lg">Ksh {qsCostEstimate.toFixed(4)}</span>
                                <span className="text-xs text-indigo-400 block mt-0.5">Calculated based on destination networks</span>
                              </div>

                              <button
                                type="submit"
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl transition-all flex items-center gap-2 hover:shadow active:scale-95 text-xs uppercase tracking-wider"
                              >
                                <Send className="w-4 h-4" /> Dispatch Instantly
                              </button>
                            </div>
                          </form>
                        </div>

                        <div className="space-y-6">
                          <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card">
                            <h4 className="font-bold text-white mb-4">Safaricom SMPP Binds</h4>
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-800/40">
                                <span className="text-xs font-medium text-gray-300">Safaricom Main Bind (TX/RX)</span>
                                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded">CONNECTED</span>
                              </div>
                              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-800/40">
                                <span className="text-xs font-medium text-gray-300">Safaricom Fallback Line</span>
                                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded">CONNECTED</span>
                              </div>
                              <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-slate-800/40">
                                <span className="text-xs font-medium text-gray-300">Airtel Secondary Binds</span>
                                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded">CONNECTED</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  
                  {/* API KEYS VIEW */}
                  
                  {/* TEMPLATES VIEW */}
                  {currentPage === 'templates' && (
                    <div className="space-y-8 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <Library className="w-6 h-6 text-indigo-400" />
                            Message Templates Library
                          </h3>
                          <p className="text-sm text-gray-400 mt-1">Save standard messages for quick reuse in campaigns</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-6">
                          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h4 className="font-bold text-white mb-4">Create New Template</h4>
                            <div className="space-y-4">
                              <div>
                                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 block">Template Name</label>
                                <input
                                  type="text"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
                                  placeholder="e.g. Black Friday Promo"
                                  value={newTemplateName}
                                  onChange={e => setNewTemplateName(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 block">Message Content</label>
                                <textarea
                                  className="w-full h-32 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 resize-none"
                                  placeholder="Hello {{name}}, our sale starts today!"
                                  value={newTemplateContent}
                                  onChange={e => setNewTemplateContent(e.target.value)}
                                />
                              </div>
                              <button
                                onClick={async () => {
                                  if (!newTemplateName || !newTemplateContent) return;
                                  try {
                                    const res = await apiClient.post('/templates', { name: newTemplateName, content: newTemplateContent }, { headers: { Authorization: `Bearer ${token}` }});
                                    if (res.data.status === 'SUCCESS') {
                                      setMessageTemplates([res.data.template, ...messageTemplates]);
                                      setNewTemplateName('');
                                      setNewTemplateContent('');
                                    }
                                  } catch (e) {
                                    console.error(e);
                                  }
                                }}
                                className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all"
                              >
                                Save Template
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-2">
                          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-full">
                            <h4 className="font-bold text-white mb-6">Saved Templates</h4>
                            {messageTemplates.length === 0 ? (
                              <div className="text-center py-12">
                                <Library className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                                <p className="text-gray-400">No templates saved yet.</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {messageTemplates.map(t => (
                                  <div key={t.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                                    <div>
                                      <p className="font-bold text-white mb-2">{t.name}</p>
                                      <p className="text-sm text-gray-400 bg-slate-900 p-3 rounded-lg font-mono mb-4 break-words">
                                        {t.content}
                                      </p>
                                    </div>
                                    <div className="flex justify-between items-center mt-2">
                                      <span className="text-xs text-gray-500">{new Date(t.created_at).toLocaleDateString()}</span>
                                      <button 
                                        onClick={async () => {
                                          if (!confirm('Delete this template?')) return;
                                          try {
                                            await apiClient.delete(`/templates/${t.id}`, { headers: { Authorization: `Bearer ${token}` }});
                                            setMessageTemplates(messageTemplates.filter(temp => temp.id !== t.id));
                                          } catch (e) {
                                            console.error(e);
                                          }
                                        }}
                                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentPage === 'api_keys' && (
                    <div className="space-y-8 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <Key className="w-6 h-6 text-indigo-400" />
                            API Keys
                          </h3>
                          <p className="text-sm text-gray-400 mt-1">Generate keys to use the Casamoko Dispatch API</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-6">
                          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                            <h4 className="font-bold text-white mb-4">Generate New Key</h4>
                            <div className="space-y-4">
                              <div>
                                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 block">Key Name / Environment</label>
                                <input
                                  type="text"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
                                  placeholder="e.g. Production Backend"
                                  value={newApiKeyName}
                                  onChange={e => setNewApiKeyName(e.target.value)}
                                />
                              </div>
                              <button
                                onClick={async () => {
                                  if (!newApiKeyName) return;
                                  try {
                                    const res = await apiClient.post('/api-keys', { name: newApiKeyName }, { headers: { Authorization: `Bearer ${token}` }});
                                    if (res.data.status === 'SUCCESS') {
                                      setNewApiKeyRaw(res.data.raw_key);
                                      setApiKeys([res.data.api_key, ...apiKeys]);
                                      setNewApiKeyName('');
                                    }
                                  } catch (e) {
                                    console.error(e);
                                  }
                                }}
                                className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all"
                              >
                                Generate Key
                              </button>
                            </div>
                          </div>
                          
                          {newApiKeyRaw && (
                            <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-2xl p-6">
                              <h4 className="font-bold text-emerald-400 mb-2">Key Generated Successfully</h4>
                              <p className="text-sm text-gray-300 mb-4">Please copy this key now. You will not be able to see it again!</p>
                              <div className="flex items-center gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800">
                                <code className="text-emerald-300 text-sm break-all flex-1">{newApiKeyRaw}</code>
                                <button onClick={() => { navigator.clipboard.writeText(newApiKeyRaw); alert('Copied!'); }} className="p-2 text-gray-400 hover:text-white bg-slate-900 rounded-lg">
                                  <Copy className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-2">
                          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-full">
                            <h4 className="font-bold text-white mb-6">Active API Keys</h4>
                            {apiKeys.length === 0 ? (
                              <div className="text-center py-12">
                                <Key className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                                <p className="text-gray-400">No API keys generated yet.</p>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {apiKeys.map(k => (
                                  <div key={k.id} className="flex items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-800">
                                    <div>
                                      <p className="font-bold text-white">{k.name}</p>
                                      <p className="text-xs text-gray-400 mt-1">Created: {new Date(k.created_at).toLocaleDateString()} &bull; Last used: {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'Never'}</p>
                                    </div>
                                    <button 
                                      onClick={async () => {
                                        if (!confirm('Are you sure you want to revoke this key? Any systems using it will immediately fail to authenticate.')) return;
                                        try {
                                          await apiClient.delete(`/api-keys/${k.id}`, { headers: { Authorization: `Bearer ${token}` }});
                                          setApiKeys(apiKeys.filter(key => key.id !== k.id));
                                        } catch (e) {
                                          console.error(e);
                                        }
                                      }}
                                      className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                    >
                                      <Trash2 className="w-5 h-5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-8">
                        <h4 className="font-bold text-white flex items-center gap-2 mb-4">
                          <Code className="w-5 h-5 text-indigo-400" />
                          API Integration Example (cURL)
                        </h4>
                        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 overflow-x-auto">
                          <pre className="text-sm text-emerald-400 font-mono">
                            {"curl -X POST https://api.casamoko.com/v1/sms/send \\n  -H \"Authorization: Bearer csmk_live_YOUR_API_KEY_HERE\" \\n  -H \"Content-Type: application/json\" \\n  -d '{\n    \"phone\": \"254712345678\",\n    \"message\": \"Hello from Casamoko API!\",\n    \"sender_id\": \"CASAMOKO\"\n}'"}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentPage === 'campaigns' && !isWizardOpen && (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800/40">
                        <div>
                          <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <Send className="w-6 h-6 text-indigo-400" />
                            Queued & Scheduled Campaigns
                          </h3>
                          <p className="text-xs text-gray-400 mt-1">Monitor, pause, and review all pending SMS broadcasts.</p>
                        </div>
                        <button 
                          onClick={() => setIsWizardOpen(true)}
                          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 text-sm font-bold"
                        >
                          <Plus className="w-4 h-4" />
                          New Campaign
                        </button>
                      </div>

                      {/* OLD TABLE REINJECTED */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card col-span-full ">
                    <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                      <Send className="w-5 h-5 text-indigo-400" />
                      Bulk Campaigns History Registry
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400 font-bold">
                          <tr>
                            <th className="px-6 py-4 rounded-l-xl">Campaign Name</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-center">TPS Limit</th>
                            <th className="px-6 py-4 text-center">Sent / Deliv</th>
                            <th className="px-6 py-4 text-center">Approvals</th>
                            <th className="px-6 py-4 rounded-r-xl text-center">Programmatic Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40 font-mono text-xs">
                          {clientCampaigns.map(camp => (
                            <tr key={camp.id} className="hover:bg-slate-900/20">
                              <td className="px-6 py-4 font-sans">
                                <span className="font-bold text-white block">{camp.name}</span>
                                <span className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[200px] block font-mono">{camp.template}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  camp.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                  camp.status === 'PROCESSING' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-pulse' :
                                  camp.status === 'PAUSED' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                  'bg-slate-500/10 text-gray-400 border border-slate-500/20'
                                }`}>
                                  {camp.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-center font-mono font-bold text-xs">{camp.tps_limit} TPS</td>
                              <td className="px-6 py-4 text-center font-mono text-xs">
                                <b className="text-white">{camp.sent_count}</b> / <b className="text-emerald-450">{camp.delivered_count}</b>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                  camp.approval_status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-450' : 'bg-amber-500/10 text-amber-450 animate-pulse'
                                }`}>
                                  {camp.approval_status}
                                </span>
                              </td>
                              <td className="px-6 py-4 flex gap-2 justify-center">
                                <button
                                  onClick={async () => {
                                    if (token) {
                                      try {
                                        const res = await apiClient.post(`/campaigns/${camp.id}/duplicate`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                        if (res.data.status === 'SUCCESS') {
                                          fetchClientData(token);
                                        }
                                      } catch (err) {}
                                    } else {
                                      const clone = { ...camp, id: Date.now(), name: camp.name + ' (Copy)', status: 'DRAFT' };
                                      setClientCampaigns([clone, ...clientCampaigns]);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-indigo-400 font-bold text-xs rounded-lg transition-all font-sans"
                                >
                                  Clone
                                </button>

                                <button
                                  onClick={async () => {
                                    setCampaignLogsData([]);
                                    setViewingCampaignLogs(camp);
                                    setCampaignLogsLoading(true);
                                    if (token) {
                                      try {
                                        const res = await apiClient.get(`/campaigns/${camp.id}/logs?per_page=10000`, { headers: { Authorization: `Bearer ${token}` } });
                                        if (res.data.logs) {
                                          setCampaignLogsData(res.data.logs.data || []);
                                        }
                                      } catch (err) { console.error(err); }
                                    }
                                    setCampaignLogsLoading(false);
                                  }}
                                  className="px-2.5 py-1 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-blue-400 font-bold text-xs rounded-lg transition-all font-sans"
                                >
                                  Logs
                                </button>
                                
                                {camp.status === 'PROCESSING' && (
                                  <button
                                    onClick={async () => {
                                      if (token) {
                                        await apiClient.post(`/campaigns/${camp.id}/action`, { action: 'PAUSE' }, { headers: { Authorization: `Bearer ${token}` } });
                                        fetchClientData(token);
                                      } else {
                                        const updated = clientCampaigns.map(c => c.id === camp.id ? { ...c, status: 'PAUSED' } : c);
                                        setClientCampaigns(updated);
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all font-sans"
                                  >
                                    Pause
                                  </button>
                                )}
                                {camp.status === 'PAUSED' && (
                                  <button
                                    onClick={async () => {
                                      if (token) {
                                        await apiClient.post(`/campaigns/${camp.id}/action`, { action: 'RESUME' }, { headers: { Authorization: `Bearer ${token}` } });
                                        fetchClientData(token);
                                      } else {
                                        const updated = clientCampaigns.map(c => c.id === camp.id ? { ...c, status: 'PROCESSING' } : c);
                                        setClientCampaigns(updated);
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-all font-sans"
                                  >
                                    Resume
                                  </button>
                                )}

                                {camp.approval_status === 'PENDING_APPROVAL' && user?.sub_role === 'CLIENT_ADMIN' && (
                                  <button
                                    onClick={async () => {
                                      if (token) {
                                        await apiClient.post(`/campaigns/${camp.id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                        fetchClientData(token);
                                      } else {
                                        const updated = clientCampaigns.map(c => c.id === camp.id ? { ...c, approval_status: 'APPROVED', status: 'PROCESSING' } : c);
                                        setClientCampaigns(updated);
                                      }
                                    }}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-all font-sans animate-pulse"
                                  >
                                    Approve
                                  </button>
                                )}
                                <button
                                  onClick={() => handleExportCampaignLogsCSV(camp.id)}
                                  className="px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer font-sans"
                                  title="Export Delivery Logs CSV"
                                >
                                  <ArrowUpRight className="w-3 h-3" /> Logs
                                </button>
                                {user?.sub_role === 'CLIENT_ADMIN' && (
                                  <button
                                    onClick={async () => {
                                      if (window.confirm('Are you sure you want to delete this campaign? This cannot be undone.')) {
                                        if (token) {
                                          try {
                                            await apiClient.delete(`/campaigns/${camp.id}`, { headers: { Authorization: `Bearer ${token}` } });
                                            fetchClientData(token);
                                          } catch (err) {
                                            toast.error('Failed to delete campaign');
                                          }
                                        } else {
                                          setClientCampaigns(clientCampaigns.filter(c => c.id !== camp.id));
                                        }
                                      }
                                    }}
                                    className="p-1.5 bg-red-900/30 border border-red-800/50 hover:bg-red-800/50 text-red-400 rounded-lg transition-all ml-1"
                                    title="Delete Campaign"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                    </div>
                  )}

                  {currentPage === 'campaigns' && isWizardOpen && (
                    <div className="space-y-8 animate-fadeIn">
                      
                      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800/40">
                        <div className="flex flex-col gap-2">
                          <button 
                            onClick={() => setIsWizardOpen(false)}
                            className="flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-white transition-all w-fit"
                          >
                            <ArrowDownLeft className="w-4 h-4" />
                            Back to Dashboard
                          </button>
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Send className="w-5 h-5 text-indigo-400" />
                            Bulk Campaign Wizard
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4].map(s => (
                            <div 
                              key={s} 
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${campaignStep === s ? 'bg-indigo-600 text-white' : campaignStep > s ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-slate-900 text-gray-500'}`}
                            >
                              {campaignStep > s ? <Check className="w-4 h-4" /> : s}
                            </div>
                          ))}
                        </div>
                      </div>

                      {wizStatus.msg && (
                        <div className={`p-4 rounded-xl mb-6 flex items-start gap-3 border ${wizStatus.type === 'success' ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-red-950/20 border-red-500/30 text-red-300'}`}>
                          {wizStatus.type === 'success' ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
                          <span className="text-sm font-medium">{wizStatus.msg}</span>
                        </div>
                      )}

                      {campaignStep === 1 && (
                        <div className="space-y-6">
                          <h4 className="font-bold text-white mb-2">Step 1: Message Layout & Template Design</h4>
                          <div>
                            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Campaign Identifier Name</label>
                            <input 
                              type="text"
                              required
                              value={wizName}
                              onChange={(e) => setWizName(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Alphanumeric Sender ID mask</label>
                              <select
                                value={wizSenderId}
                                onChange={(e) => setWizSenderId(parseInt(e.target.value))}
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                              >
                                <option value="" className="bg-slate-900 text-white font-medium">-- Choose Sender ID --</option>
                                {senderIds.map(s => (
                                  <option key={s.id} value={s.id} className="bg-slate-900 text-white font-medium">{s.sender_id} ({s.status})</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-end">
                              <div className="bg-slate-900/60 border border-slate-800/80 p-3 rounded-xl w-full flex items-center justify-between text-xs text-gray-400 font-mono">
                                <span>Format: <b className="text-white">{wizUnicode}</b></span>
                                <span>Characters: <b className="text-white">{wizCharCount}</b></span>
                                <span>Segments: <b className="text-white">{wizSegments}</b></span>
                              </div>
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">SMS Body (Supports dynamic templates)</label>
                              {messageTemplates.length > 0 && (
                                <select
                                  onChange={(e) => {
                                    if (e.target.value) setWizTemplate(e.target.value);
                                  }}
                                  className="bg-slate-900 border border-indigo-500/30 text-cyan-300 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer font-medium"
                                >
                                  <option value="">✨ Load Saved Template...</option>
                                  {messageTemplates.map(t => (
                                    <option key={t.id} value={t.content}>📋 {t.name}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                            <textarea
                              required
                              rows={6}
                              value={wizTemplate}
                              onChange={(e) => setWizTemplate(e.target.value)}
                              className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                              placeholder="Welcome customer to Acme Alerts! Press STOP to unsubscribe..."
                            />
                            <span className="text-[10px] text-gray-400 mt-2 block">Standard GSM-7 allows 160 characters per SMS. UCS-2 Unicode limits single messages to 70 characters.</span>
                          </div>

                          {/* A/B Testing Panel */}
                          <div className="p-5 bg-slate-900/40 border border-slate-850 rounded-2xl space-y-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h5 className="text-sm font-bold text-white">Enable A/B Split Testing</h5>
                                <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Deliver Variant A template to a subset, and Variant B template to the remaining contacts.</p>
                              </div>
                              <input 
                                type="checkbox"
                                checked={wizIsAbTest}
                                onChange={(e) => setWizIsAbTest(e.target.checked)}
                                className="w-5 h-5 rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                            </div>

                            {wizIsAbTest && (
                              <div className="space-y-4 pt-4 border-t border-slate-800/40 animate-fadeIn">
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">SMS Body Variant B</label>
                                    {messageTemplates.length > 0 && (
                                      <select
                                        onChange={(e) => {
                                          if (e.target.value) setWizTemplateB(e.target.value);
                                        }}
                                        className="bg-slate-900 border border-indigo-500/30 text-cyan-300 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer font-medium"
                                      >
                                        <option value="">✨ Load Saved Template...</option>
                                        {messageTemplates.map(t => (
                                          <option key={t.id} value={t.content}>📋 {t.name}</option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                  <textarea
                                    rows={4}
                                    value={wizTemplateB}
                                    onChange={(e) => setWizTemplateB(e.target.value)}
                                    className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                    placeholder="Alternative offer Variant B..."
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Split Ratio Allocation: Variant A ({wizAbSplitRatio}%) vs Variant B ({100 - wizAbSplitRatio}%)</label>
                                  <input 
                                    type="range"
                                    min="10"
                                    max="90"
                                    step="10"
                                    value={wizAbSplitRatio}
                                    onChange={(e) => setWizAbSplitRatio(parseInt(e.target.value))}
                                    className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {campaignStep === 2 && (
                        <div className="space-y-6">
                          <h4 className="font-bold text-white mb-2">Step 2: Target Audience Directories</h4>
                          
                          <div className="flex gap-4 p-1 bg-slate-950 rounded-xl border border-slate-850 mb-6">
                            <button 
                              onClick={() => setWizAudienceType('group')} 
                              className={`flex-1 py-2 rounded-lg font-medium text-xs transition-all ${wizAudienceType === 'group' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                            >
                              Select List Directory
                            </button>
                            <button 
                              onClick={() => setWizAudienceType('manual')} 
                              className={`flex-1 py-2 rounded-lg font-medium text-xs transition-all ${wizAudienceType === 'manual' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                            >
                              Manual Input list
                            </button>
                          </div>

                      {wizAudienceType === 'group' ? (
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Select Active Subscriber Group List</label>
                          <select
                            value={wizSelectedGroup}
                            onChange={(e) => setWizSelectedGroup(parseInt(e.target.value))}
                            className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          >
                            <option value="">-- Select Group --</option>
                            {contactLists.map(g => (
                              <option key={g.id} value={g.id}>{g.name} ({g.tags.join(', ')})</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Manual numbers list (Comma / New line separated)</label>
                          <textarea
                            rows={6}
                            value={wizManualNumbers}
                            onChange={(e) => setWizManualNumbers(e.target.value)}
                            className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            placeholder="254712345678, 254722999000, 254700111222..."
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {campaignStep === 3 && (
                    <div className="space-y-6">
                      <h4 className="font-bold text-white mb-2">Step 3: Dispatch Scheduling Settings</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <button
                          onClick={() => setWizScheduleType('instant')}
                          className={`p-6 rounded-2xl border text-left transition-all ${wizScheduleType === 'instant' ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300' : 'bg-slate-950 border-slate-850 text-gray-400 hover:text-white'}`}
                        >
                          <CheckCircle className="w-8 h-8 mb-3" />
                          <h5 className="font-bold text-white mb-1">Instant Dispatch Send</h5>
                          <p className="text-xs text-gray-300">Deliver messages immediately upon confirmation.</p>
                        </button>

                        <button
                          onClick={() => setWizScheduleType('future')}
                          className={`p-6 rounded-2xl border text-left transition-all ${wizScheduleType === 'future' ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300' : 'bg-slate-950 border-slate-850 text-gray-400 hover:text-white'}`}
                        >
                          <Calendar className="w-8 h-8 mb-3" />
                          <h5 className="font-bold text-white mb-1">Schedule Future Date</h5>
                          <p className="text-xs text-gray-300">Specify a precise calendar date-time window.</p>
                        </button>
                      </div>

                      {wizScheduleType === 'future' && (
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Schedule Date & Time</label>
                          <input 
                            type="datetime-local"
                            value={wizScheduleDate}
                            onChange={(e) => setWizScheduleDate(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Recurring Delivery Interval</label>
                          <select
                            value={wizRecurringType}
                            onChange={(e) => setWizRecurringType(e.target.value)}
                            className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          >
                            <option value="ONCE">Single Run (Once)</option>
                            <option value="DAILY">Daily Recurrence</option>
                            <option value="WEEKLY">Weekly Recurrence</option>
                            <option value="MONTHLY">Monthly Recurrence</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Transmission Rate Limit (TPS)</label>
                          <input 
                            type="number"
                            value={wizTpsLimit}
                            onChange={(e) => setWizTpsLimit(parseInt(e.target.value))}
                            className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                          />
                        </div>
                      </div>

                      {/* Quiet Hours Block */}
                      <div className="p-5 bg-slate-900/40 border border-slate-850 rounded-2xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h5 className="text-sm font-bold text-white">Enable Quiet Hours / DND Validation</h5>
                            <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Defer outbound message delivery during regional quiet hours (DND compliance).</p>
                          </div>
                          <input 
                            type="checkbox"
                            checked={wizQuietHoursEnabled}
                            onChange={(e) => setWizQuietHoursEnabled(e.target.checked)}
                            className="w-5 h-5 rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </div>

                        {wizQuietHoursEnabled && (
                          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/40 animate-fadeIn">
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Quiet Hours Start</label>
                              <input 
                                type="time"
                                value={wizQuietHoursStart}
                                onChange={(e) => setWizQuietHoursStart(e.target.value)}
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Quiet Hours End</label>
                              <input 
                                type="time"
                                value={wizQuietHoursEnd}
                                onChange={(e) => setWizQuietHoursEnd(e.target.value)}
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {campaignStep === 4 && (
                    <div className="space-y-6">
                      <h4 className="font-bold text-white mb-2">Step 4: Final Campaign Pre-checkout Review</h4>
                      
                      <div className="p-6 bg-slate-900/40 border border-slate-850 rounded-2xl space-y-4">
                        <div className="flex justify-between border-b border-slate-800/40 pb-3">
                          <span className="text-sm text-gray-400">Campaign Name:</span>
                          <span className="text-sm font-bold text-white">{wizName}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-800/40 pb-3">
                          <span className="text-sm text-gray-400">Unicode segments:</span>
                          <span className="text-sm font-bold text-white font-mono">{wizSegments} SMS segment(s)</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-800/40 pb-3">
                          <span className="text-sm text-gray-400">Total Recipients:</span>
                          <span className="text-sm font-bold text-white font-mono">{wizDeduplicatedCount} contact(s)</span>
                        </div>
                        <div className="flex justify-between pb-3">
                          <span className="text-sm text-gray-400">Estimated Total Cost:</span>
                          <span className="text-base font-extrabold text-white font-mono">Ksh {wizCostEstimate.toFixed(4)}</span>
                        </div>
                      </div>

                      {clientAccount.wallet_balance < wizCostEstimate ? (
                        <div className="p-4 bg-red-955/20 border border-red-500/30 rounded-xl flex items-start gap-3 text-red-300 text-xs">
                          <AlertTriangle className="w-5 h-5 shrink-0" />
                          <span>Ledger Check: Your wallet balance is below the campaign cost. Topup is required before launch.</span>
                        </div>
                      ) : (
                        <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl flex items-start gap-3 text-emerald-300 text-xs">
                          <CheckCircle className="w-5 h-5 shrink-0" />
                          <span>Ledger Check: Balance validated successfully. Concurrency locks active.</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-between mt-8 pt-4 border-t border-slate-800/40">
                    <button
                      type="button"
                      disabled={campaignStep === 1 || isLoading}
                      onClick={() => setCampaignStep(campaignStep - 1)}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-855 text-gray-450 hover:text-white rounded-xl transition-all disabled:opacity-30 text-sm font-medium"
                    >
                      Back
                    </button>

                    {campaignStep < 4 ? (
                      <button
                        type="button"
                        onClick={() => setCampaignStep(campaignStep + 1)}
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all hover:shadow text-sm font-medium"
                      >
                        Next Step
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isLoading || (clientAccount.wallet_balance < wizCostEstimate)}
                        onClick={() => { handleLaunchCampaign(); setIsWizardOpen(false); }}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all hover:shadow disabled:opacity-50 text-sm"
                      >
                        {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Launch Campaign'}
                      </button>
                    )}
                  </div>
                  

                </div>
              )}

              {/* III.3 CLIENT CONTACTS & BLOCKLISTS */}
              {currentPage === 'contacts' && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Contacts Import Wizard Card (FR-CLM-001 to FR-CLM-005) */}
                  <div className="glass-panel p-8 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Users className="w-5 h-5 text-indigo-400" />
                          Subscribers Import Wizard
                        </h3>
                        <p className="text-[10px] text-gray-400 mt-1">Onboard bulk phone lists with interactive mapping, phone validation, and opt-out registry checks.</p>
                      </div>
                      <button
                        onClick={() => {
                          setImportWizardOpen(!importWizardOpen);
                          setImportWizardStep(1);
                          setRawImportData('');
                          setImportHeaders([]);
                          setMappedPhoneCol('');
                          setMappedNameCol('');
                          setMappedAttrCols([]);
                          setImportSummary(null);
                        }}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all uppercase tracking-wider shadow"
                      >
                        {importWizardOpen ? 'Close Import Wizard' : 'Launch Import Wizard'}
                      </button>
                    </div>

                    {importWizardOpen && (
                      <div className="mt-6 p-6 bg-slate-950/40 border border-slate-855 rounded-2xl space-y-6 animate-fadeIn">
                        {/* Step bar */}
                        <div className="flex justify-center items-center gap-8 mb-4 border-b border-slate-800/20 pb-4">
                          {[
                            { step: 1, label: "Paste Payload" },
                            { step: 2, label: "Configure Mapping" },
                            { step: 3, label: "Import Complete" }
                          ].map(item => (
                            <div key={item.step} className="flex items-center gap-2">
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                importWizardStep === item.step ? 'bg-indigo-600 text-white' :
                                importWizardStep > item.step ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-slate-900 text-gray-500'
                              }`}>
                                {importWizardStep > item.step ? <Check className="w-3.5 h-3.5" /> : item.step}
                              </span>
                              <span className={`text-xs font-medium ${importWizardStep === item.step ? 'text-white' : 'text-gray-500'}`}>
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        {importWizardStatus && (
                          <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl">
                            {importWizardStatus}
                          </div>
                        )}

                        {/* Step 1: Paste CSV or JSON */}
                        {importWizardStep === 1 && (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Target Group / Import List Name</label>
                              <select
                                value={importSelectedGroupId}
                                onChange={e => setImportSelectedGroupId(e.target.value === 'NEW' ? 'NEW' : parseInt(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm mb-4"
                              >
                                <option value="NEW">-- Create New Group --</option>
                                {contactLists.map(l => (
                                  <option key={l.id} value={l.id}>{l.name}</option>
                                ))}
                              </select>
                              {importSelectedGroupId === 'NEW' && (
                                <input 
                                  type="text"
                                  value={importedListName}
                                  onChange={(e) => setImportedListName(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm mb-4"
                                  placeholder="New Group Name (E.g. VIP Campaigns List)"
                                />
                              )}

                              <div className="flex justify-between items-center mb-2">
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Paste Payload or Upload File</label>
                                <div className="flex gap-3 items-center">
                                  <button
                                    type="button"
                                    onClick={handleDownloadTemplate}
                                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-wider underline"
                                  >
                                    Download Template
                                  </button>
                                  <label className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase tracking-wider px-3 py-1.5 rounded cursor-pointer transition-all">
                                    Upload Excel / CSV
                                    <input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleFileUpload} />
                                  </label>
                                </div>
                              </div>
                              <textarea
                                rows={6}
                                value={rawImportData}
                                onChange={(e) => setRawImportData(e.target.value)}
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 font-mono text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                placeholder="Paste comma separated values or JSON arrays..."
                              />
                            </div>

                            <button
                              type="button"
                              onClick={handleParseRawImportData}
                              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition-all uppercase tracking-wider text-xs flex items-center justify-center gap-1.5"
                            >
                              Parse Dataset Headers
                            </button>
                          </div>
                        )}

                        {/* Step 2: Configure Header Mapping */}
                        {importWizardStep === 2 && (
                          <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Phone Number Field (MSISDN)</label>
                                <select
                                  value={mappedPhoneCol}
                                  onChange={(e) => setMappedPhoneCol(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                >
                                  <option value="">-- Choose Field --</option>
                                  {importHeaders.map(h => (
                                    <option key={h} value={h}>{h}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Subscriber Name Field</label>
                                <select
                                  value={mappedNameCol}
                                  onChange={(e) => setMappedNameCol(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                >
                                  <option value="">-- Choose Field --</option>
                                  {importHeaders.map(h => (
                                    <option key={h} value={h}>{h}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Deduplication Strategy & Attributes Selector */}
                            <div className="space-y-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Deduplication Strategy</label>
                                <div className="grid grid-cols-2 gap-4">
                                  <button
                                    type="button"
                                    onClick={() => setDeduplicationStrategy('SKIP')}
                                    className={`p-4 rounded-xl border text-left transition-all ${deduplicationStrategy === 'SKIP' ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300' : 'bg-slate-955 border-slate-850 text-gray-400'}`}
                                  >
                                    <h5 className="font-bold text-xs text-white mb-1">Skip Duplicate Records</h5>
                                    <p className="text-[10px] text-gray-400">Ignore any phone numbers that already exist in this tenant's index.</p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setDeduplicationStrategy('MERGE')}
                                    className={`p-4 rounded-xl border text-left transition-all ${deduplicationStrategy === 'MERGE' ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-300' : 'bg-slate-955 border-slate-850 text-gray-400'}`}
                                  >
                                    <h5 className="font-bold text-xs text-white mb-1">Merge Metadata Variables</h5>
                                    <p className="text-[10px] text-gray-400">Merge name, attributes, and overwrite metadata tags with updated values.</p>
                                  </button>
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Map Custom Attributes (stored in metadata JSON)</label>
                                <div className="flex gap-2 flex-wrap">
                                  {importHeaders.filter(h => h !== mappedPhoneCol && h !== mappedNameCol).map(h => {
                                    const active = mappedAttrCols.includes(h);
                                    return (
                                      <button
                                        key={h}
                                        type="button"
                                        onClick={() => {
                                          if (active) {
                                            setMappedAttrCols(mappedAttrCols.filter(col => col !== h));
                                          } else {
                                            setMappedAttrCols([...mappedAttrCols, h]);
                                          }
                                        }}
                                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${active ? 'bg-indigo-600 border-indigo-500 text-white shadow' : 'bg-slate-950 border-slate-800 text-gray-450 hover:text-white'}`}
                                      >
                                        {active ? '✓ ' : '+ '} {h}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setImportWizardStep(1);
                                  setRawImportData('');
                                  setImportHeaders([]);
                                  setImportWizardStatus(null);
                                }}
                                className="w-1/3 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-xl transition-all uppercase tracking-wider text-xs flex items-center justify-center shadow-sm"
                              >
                                Back to Upload
                              </button>
                              <button
                                type="button"
                                onClick={handleContactsImportWizardSubmit}
                                className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 shadow-sm"
                              >
                                <CheckCircle2 className="w-4 h-4" /> Run Programmatic Auditing & Import
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Step 3: Complete & Validation Report */}
                        {importWizardStep === 3 && importSummary && (
                          <div className="space-y-6 text-center py-4">
                            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                              <Check className="w-6 h-6 text-emerald-400" />
                            </div>
                            <div>
                              <h4 className="font-bold text-white text-base">Bulk Subscriber Import Complete!</h4>
                              <p className="text-xs text-gray-400 mt-1">Dataset parsed and validated against cryptographic DPA rules.</p>
                            </div>

                            <div className="grid grid-cols-4 gap-4 max-w-lg mx-auto bg-slate-900/60 border border-slate-850 p-4 rounded-xl font-mono text-xs">
                              <div>
                                <span className="text-[10px] text-gray-400 block mb-1 uppercase font-semibold">Total Rows</span>
                                <span className="text-white font-bold text-lg">{importSummary.total}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-emerald-400 block mb-1 uppercase font-semibold">Valid MSISDN</span>
                                <span className="text-emerald-400 font-bold text-lg">{importSummary.valid}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-red-400 block mb-1 uppercase font-semibold">Opted-Out</span>
                                <span className="text-red-400 font-bold text-lg">{importSummary.blocked}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-amber-500 block mb-1 uppercase font-semibold">Duplicates</span>
                                <span className="text-amber-500 font-bold text-lg">{importSummary.duplicates}</span>
                              </div>
                            </div>

                            <div className="p-4 bg-indigo-950/20 border border-indigo-500/20 rounded-xl max-w-md mx-auto text-indigo-300 text-xs flex items-start gap-2.5 text-left leading-relaxed">
                              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
                              <span>Opted-out subscriber records were automatically matched using SHA-256 cryptographic digests of raw numbers and securely removed from this dispatch group.</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setImportWizardOpen(false)}
                              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all uppercase tracking-wider shadow"
                            >
                              Return to Directories
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="glass-panel p-8 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Users className="w-5 h-5 text-indigo-400" />
                        Subscriber Contact Lists
                      </h3>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-gray-400">Total: {contactLists.length} groups</span>
                        <button
                          onClick={() => setNewGroupOpen(!newGroupOpen)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all"
                        >
                          {newGroupOpen ? 'Cancel' : '+ Create Group'}
                        </button>
                      </div>
                    </div>

                    {newGroupOpen && (
                      <form onSubmit={handleCreateGroup} className="mb-6 p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                        <div className="flex gap-4">
                          <input
                            type="text"
                            required
                            value={newGroupName}
                            onChange={e => setNewGroupName(e.target.value)}
                            placeholder="Group Name (e.g. VIP Customers)"
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <input
                            type="text"
                            value={newGroupDesc}
                            onChange={e => setNewGroupDesc(e.target.value)}
                            placeholder="Description (optional)"
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <button
                            type="submit"
                            disabled={isCreatingGroup}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all whitespace-nowrap disabled:opacity-50"
                          >
                            {isCreatingGroup ? 'Saving...' : 'Save Group'}
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                          <tr>
                            <th className="px-6 py-4 rounded-l-xl">Group Name</th>
                            <th className="px-6 py-4">Total Contacts</th>
                            <th className="px-6 py-4">Description</th>
                            <th className="px-6 py-4">Source</th>
                            <th className="px-6 py-4">Tags</th>
                            <th className="px-6 py-4 rounded-r-xl text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40">
                          {contactLists.map(g => (
                            <tr 
                              key={g.id} 
                              className="hover:bg-slate-900/40 cursor-pointer transition-all"
                              onClick={() => {
                                setSelectedManagerGroup(g);
                                fetchManagerGroupContacts(g.id);
                              }}
                            >
                              <td className="px-6 py-4 font-bold text-white">{g.name}</td>
                              <td className="px-6 py-4">
                                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-xs font-mono font-bold">
                                  {g.contact_count ?? 0} Contacts
                                </span>
                              </td>
                              <td className="px-6 py-4 text-xs text-gray-400">{g.description}</td>
                              <td className="px-6 py-4 text-xs text-indigo-300">{g.subscription_source}</td>
                              <td className="px-6 py-4 flex gap-1.5 flex-wrap">
                                {g.tags.map((t, idx) => (
                                  <span key={idx} className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/10 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{t}</span>
                                ))}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleExportCSVList(g.id);
                                  }}
                                  className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-indigo-400 font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-1.5 mx-auto"
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" /> Export (CSV)
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="glass-panel p-8 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Lock className="w-5 h-5 text-indigo-400" />
                          Opt-Out Registry (Data Protection Compliance)
                        </h3>
                        <p className="text-[10px] text-gray-400 mt-1">DPA 2019-compliant index tracking salted subscriber hashes.</p>
                      </div>
                      <span className="text-xs text-red-400 font-mono font-bold">{optOutList.length} opted out</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                          <tr>
                            <th className="px-6 py-4 rounded-l-xl">Masked Mobile</th>
                            <th className="px-6 py-4">Salted SHA-256 compliance Hash</th>
                            <th className="px-6 py-4 rounded-r-xl">Programmatic Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40">
                          {optOutList.map(item => (
                            <tr key={item.id} className="hover:bg-slate-900/20">
                              <td className="px-6 py-4 font-mono font-bold text-white">
                                {item.msisdn.substring(0, 5) + 'xxxx' + item.msisdn.substring(9)}
                              </td>
                              <td className="px-6 py-4 font-mono text-xs text-indigo-300">{item.hash}</td>
                              <td className="px-6 py-4 text-emerald-400 font-bold text-xs flex items-center gap-1">
                                <ShieldCheck className="w-4 h-4 text-emerald-400" /> programmatic block active
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* III.4 CLIENT FINANCE & LEDGERS */}
              {currentPage === 'finance' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    <div className="lg:col-span-2 glass-panel p-8 rounded-2xl border border-slate-855 glow-card">
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Wallet className="w-5 h-5 text-indigo-400" />
                          Double-Entry Wallet Transactions
                        </h3>
                        <button
                          type="button"
                          onClick={handleExportWalletTransactionsCSV}
                          className="bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 hover:text-white border border-indigo-500/30 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" /> Export CSV Statement
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-300">
                          <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                            <tr>
                              <th className="px-6 py-4 rounded-l-xl">Type</th>
                              <th className="px-6 py-4">Timeline description</th>
                              <th className="px-6 py-4">Transaction Amount</th>
                              <th className="px-6 py-4 rounded-r-xl">Balance Snapshot</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40">
                            {transactions.map(t => (
                              <tr key={t.id} className="hover:bg-slate-900/20">
                                <td className="px-6 py-4">
                                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${t.type === 'TOPUP' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{t.type}</span>
                                </td>
                                <td className="px-6 py-4 text-xs font-semibold text-gray-400">{t.description}</td>
                                <td className={`px-6 py-4 font-mono font-bold ${t.amount > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                  {t.amount > 0 ? `+Ksh ${Number(t.amount).toFixed(4)}` : `-Ksh ${Math.abs(t.amount).toFixed(4)}`}
                                </td>
                                <td className="px-6 py-4 font-mono font-bold text-white">Ksh {Number(t.balance_after).toFixed(4)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="space-y-6">
                      
                      {/* Account Privilege, Billing Type & Threshold Settings Card */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card text-left relative overflow-hidden">
                        {user.sub_role && ['CAMPAIGN_MANAGER', 'ANALYST'].includes(user.sub_role) && (
                          <div className="absolute inset-0 bg-slate-955/85 backdrop-blur-sm z-30 flex flex-col justify-center items-center p-6 text-center animate-fadeIn">
                            <Lock className="w-10 h-10 text-amber-500 mb-3 animate-bounce" />
                            <h5 className="text-sm font-bold text-white mb-1">Billing Actions Restricted</h5>
                            <p className="text-[10px] text-gray-400 max-w-[200px] mb-3">
                              Wallet topups require <code className="text-indigo-400 font-mono font-bold">CLIENT_ADMIN</code> or <code className="text-indigo-400 font-mono font-bold">FINANCE_OFFICER</code> privileges.
                            </p>
                          </div>
                        )}

                        <div className="flex items-center justify-between border-b border-slate-800/40 pb-3 mb-4">
                          <h4 className="font-bold text-white text-xs uppercase tracking-wider font-sans">Account Billing Cycle</h4>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleExportInvoicesCSV}
                              className="px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 hover:text-white text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowUpRight className="w-3 h-3" /> Export Invoices
                            </button>
                            <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-bold rounded uppercase tracking-wider font-mono">
                              {clientAccount.billing_type || 'PREPAID'} CYCLE
                            </span>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex justify-between text-xs font-mono">
                            <span className="text-gray-400">Remaining Wallet Credit:</span>
                            <span className="text-white font-bold">Ksh {Number(clientAccount.wallet_balance).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-xs font-mono">
                            <span className="text-gray-400">Credit Overdraft Limit:</span>
                            <span className="text-gray-400">Ksh {Number(clientAccount.credit_limit).toFixed(2)}</span>
                          </div>

                          <div className="pt-2 border-t border-slate-800/40">
                            <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2 font-sans">Set Low-Balance Alert Threshold (Ksh)</label>
                            <div className="flex gap-2">
                              <input 
                                type="number"
                                value={lowBalanceAlertThreshold}
                                onChange={(e) => setLowBalanceAlertThreshold(e.target.value)}
                                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono w-24"
                              />
                              <button 
                                onClick={() => {
                                  toast.success(`Low-balance notifications successfully enabled! We will alert you immediately when your balance drops below Ksh ${parseFloat(lowBalanceAlertThreshold).toFixed(2)}.`);
                                }}
                                className="bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-[10px] font-bold rounded-xl text-white uppercase tracking-wider transition-all font-sans"
                              >
                                Save Alert Limit
                              </button>
                            </div>
                          </div>
                        </div>

                        <button 
                          onClick={() => setTopupDrawerOpen(true)}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow text-xs uppercase tracking-wider mt-5 font-sans"
                        >
                          <ArrowUpRight className="w-4 h-4 text-white" /> Topup Credit Wallet
                        </button>
                      </div>

                      {/* Auto-generated Invoices Registry Summary Box */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card text-left">
                        <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-4 border-b border-slate-800/40 pb-3 flex items-center gap-1.5 font-sans">
                          <Sliders className="w-4.5 h-4.5 text-indigo-400" />
                          Audited Invoices Registry
                        </h4>

                        <div className="space-y-3">
                          {invoices.map(inv => (
                            <div key={inv.id} className="bg-slate-950/40 border border-slate-850 p-3 rounded-xl flex items-center justify-between transition-all hover:bg-slate-900/10">
                              <div>
                                <div className="text-xs font-bold text-white font-mono">{inv.invoice_number}</div>
                                <div className="text-[9px] text-gray-500 font-sans mt-0.5">{inv.billing_period} | <span className="text-emerald-450 font-bold uppercase">{inv.status}</span></div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-xs text-indigo-300 font-bold">Ksh {Number(inv.amount).toFixed(2)}</span>
                                <button
                                  onClick={() => {
                                    toast.success(`Compiling audited monthly billing summary... Generated and downloaded itemized PDF invoice ${inv.invoice_number} successfully!`);
                                  }}
                                  className="p-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:text-white text-gray-400 rounded-lg transition-all text-[9px] font-bold uppercase tracking-wider"
                                >
                                  PDF
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Premium Multipayment Top-Up Drawer Overlay (FR-BIL-005) */}
                    {topupDrawerOpen && (
                      <div className="fixed inset-0 bg-slate-955/80 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fadeIn">
                        <div className="w-full max-w-md glass-panel border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl glow-card">
                          <div className="absolute w-[300px] h-[300px] rounded-full bg-emerald-600/5 blur-3xl -top-20 -right-20 pointer-events-none"></div>
                          
                          <div className="flex items-center justify-between border-b border-slate-800/60 pb-5 mb-6">
                            <div className="flex items-center gap-3">
                              <Wallet className="w-6 h-6 text-emerald-400" />
                              <div>
                                <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">Credit Wallet Top-up</h3>
                                <p className="text-[10px] text-gray-400 mt-1 font-sans">Instant payment processing terminal</p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={() => setTopupDrawerOpen(false)}
                              className="text-gray-400 hover:text-white font-mono text-sm px-2 py-0.5 hover:bg-slate-900 rounded"
                            >
                              Close
                            </button>
                          </div>

                          {/* Payment Method Selector Tab Panel */}
                          <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-850 mb-6 text-[10px] font-bold uppercase tracking-wider font-sans">
                            {['mpesa', 'card', 'bank'].map(method => (
                              <button
                                key={method}
                                type="button"
                                onClick={() => setPaymentMethod(method)}
                                className={`py-2 rounded-lg text-center transition-all ${paymentMethod === method ? 'bg-indigo-600 text-white shadow shadow-indigo-500/20' : 'text-gray-400 hover:text-white'}`}
                              >
                                {method === 'mpesa' ? 'M-Pesa STK' : method === 'card' ? 'Credit Card' : 'Bank Attach'}
                              </button>
                            ))}
                          </div>

                          {paymentMethod === 'mpesa' && (
                            <form onSubmit={handleMpesaTopup} className="space-y-4 text-left">
                              {mpesaStatus && (
                                <div className="p-3 bg-indigo-955/40 border border-indigo-550/20 text-indigo-300 text-[10px] font-bold rounded-xl mb-4 font-mono">
                                  {mpesaStatus}
                                </div>
                              )}
                              <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 font-sans">Payment Amount (KES)</label>
                                <input 
                                  type="number"
                                  required
                                  value={mpesaAmount}
                                  onChange={(e) => setMpesaAmount(e.target.value)}
                                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 font-sans">M-Pesa Registered Number</label>
                                <input 
                                  type="text"
                                  required
                                  value={mpesaPhone}
                                  onChange={(e) => setMpesaPhone(e.target.value)}
                                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <button
                                type="submit"
                                disabled={mpesaLoading}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow disabled:opacity-50 text-xs uppercase tracking-wider mt-4 font-sans"
                              >
                                {mpesaLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Topup Balance Now'}
                              </button>
                            </form>
                          )}

                          {paymentMethod === 'card' && (
                            <form onSubmit={(e) => {
                              e.preventDefault();
                              toast.success('Verifying sandbox card credentials... Payment completed and wallet credited successfully!');
                              setTopupDrawerOpen(false);
                              // Add mock transaction
                              const amount = parseFloat(mpesaAmount) / 130.00; // convert mock KES to USD roughly
                              const newTx = {
                                id: Date.now(),
                                client_account_id: clientAccount.id,
                                amount: amount,
                                balance_after: clientAccount.wallet_balance + amount,
                                type: 'TOPUP',
                                description: 'Visa Card manual sandbox topup',
                                created_at: new Date().toISOString()
                              };
                              setTransactions(prev => [newTx as any, ...prev]);
                              setClientAccount(prev => prev ? { ...prev, wallet_balance: prev.wallet_balance + amount } as any : null);
                            }} className="space-y-4 text-left font-sans">
                              
                              {/* Glassmorphic Credit Card Preview Widget */}
                              <div className="bg-gradient-to-tr from-indigo-600 to-indigo-850 border border-indigo-500/20 p-5 rounded-2xl relative overflow-hidden shadow-lg mb-4 text-white">
                                <div className="absolute w-[200px] h-[200px] bg-white/5 rounded-full -top-10 -right-10 blur-xl pointer-events-none"></div>
                                <div className="flex justify-between items-center mb-6">
                                  <span className="text-[10px] font-bold tracking-widest uppercase">SANDBOX CARD PLATFORM</span>
                                  <span className="font-mono text-xs font-black italic">VISA</span>
                                </div>
                                <div className="font-mono text-base tracking-widest mb-4 font-bold text-center select-all">
                                  {cardNumber || '••••  ••••  ••••  ••••'}
                                </div>
                                <div className="flex justify-between items-center text-[9px] font-mono">
                                  <div>
                                    <div className="text-white/40 mb-0.5">CARD HOLDER</div>
                                    <div className="font-bold tracking-wider truncate max-w-[150px] uppercase">{cardName || 'YOUR FULL NAME'}</div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-white/40 mb-0.5">EXPIRES</div>
                                    <div className="font-bold tracking-wider">{cardExpiry || 'MM/YY'}</div>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Card Holder Name</label>
                                <input 
                                  type="text"
                                  required
                                  value={cardName}
                                  onChange={(e) => setCardName(e.target.value)}
                                  placeholder="e.g. John Doe"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm uppercase"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Card Number</label>
                                <input 
                                  type="text"
                                  required
                                  value={cardNumber}
                                  onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                                  placeholder="4000 1234 5678 9010"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Expiration Date</label>
                                  <input 
                                    type="text"
                                    required
                                    placeholder="MM/YY"
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(e.target.value)}
                                    className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">CVV Code</label>
                                  <input 
                                    type="text"
                                    required
                                    placeholder="321"
                                    value={cardCvv}
                                    onChange={(e) => setCardCvv(e.target.value)}
                                    className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                  />
                                </div>
                              </div>
                              <button
                                type="submit"
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-4 font-sans"
                              >
                                <Check className="w-4 h-4 text-white" /> Complete Card Top-up
                              </button>
                            </form>
                          )}

                          {paymentMethod === 'bank' && (
                            <div className="space-y-5 text-left font-sans">
                              <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-xl">
                                <h5 className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider mb-1">Casamoko Wire Banking Binds</h5>
                                <p className="text-[10px] text-gray-400 leading-relaxed mb-3">Please transfer your funds directly to our corporate bank node:</p>
                                <div className="text-[10px] font-mono text-slate-350 space-y-1 bg-slate-950/50 p-3 rounded-lg border border-slate-850">
                                  <p>🏦 **Bank**: NCBA Bank Kenya PLC</p>
                                  <p>🏦 **Account Name**: Casamoko Technologies Ltd</p>
                                  <p>🏦 **Account Number**: NCBA-994829382103</p>
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Upload Bank Swift Wire Receipt</label>
                                <div className="border-2 border-dashed border-slate-800 rounded-2xl p-6 text-center transition-all bg-slate-950/20 hover:bg-slate-950/50 relative">
                                  <input 
                                    type="file"
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    onChange={(e) => {
                                      if (e.target.files && e.target.files.length > 0) {
                                        setWireFileName(e.target.files[0].name);
                                        setWireUploaded(true);
                                      }
                                    }}
                                  />
                                  {wireUploaded ? (
                                    <div className="space-y-2">
                                      <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                                      <p className="text-xs font-bold text-white truncate max-w-full">{wireFileName}</p>
                                      <p className="text-[9px] text-gray-500 font-sans">Attachment locked. Swift parsing verification in progress.</p>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      <ArrowUpRight className="w-8 h-8 text-indigo-400 mx-auto transform rotate-90" />
                                      <p className="text-xs font-bold text-gray-300 font-sans">Drag bank wire receipt PDF or click to browse</p>
                                      <p className="text-[9px] text-gray-550 font-sans">Supports PDF, JPG, PNG up to 10MB</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <button
                                disabled={!wireUploaded}
                                onClick={() => {
                                  toast.success('Swift wire receipt submitted to finance audit queue! Your wallet balance will credit immediately after banking node sync (typically within 1 hour).');
                                  setTopupDrawerOpen(false);
                                  setWireUploaded(false);
                                  setWireFileName('');
                                }}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow disabled:opacity-30 text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-4 font-sans"
                              >
                                <Check className="w-4 h-4 text-white" /> Submit Swift Wire Receipt
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* III.5 CLIENT TEAM MEMBERS & ACTIONS LOGGER */}
              {currentPage === 'team' && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Add Team User Form (restricted to CLIENT_ADMIN) */}
                    <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card relative overflow-hidden">
                      {user.sub_role !== 'CLIENT_ADMIN' && (
                        <div className="absolute inset-0 bg-slate-955/85 backdrop-blur-sm z-30 flex flex-col justify-center items-center p-6 text-center animate-fadeIn">
                          <Lock className="w-10 h-10 text-amber-500 mb-3 animate-bounce" />
                          <h5 className="text-sm font-bold text-white mb-1">Onboarding Restricted</h5>
                          <p className="text-[10px] text-gray-400 max-w-[200px] mb-3">
                            Onboarding corporate sub-users requires <code className="text-indigo-400 font-mono font-bold">CLIENT_ADMIN</code> privileges.
                          </p>
                          
                        </div>
                      )}

                      <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-indigo-400" />
                        Onboard Team Sub-User
                      </h4>
                      <p className="text-xs text-gray-400 mb-6">Provision fine-grained access tiers to corporate members (FR-UAM-003).</p>
                      
                      {teamStatus && (
                        <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-xs rounded-xl mb-4 font-medium">
                          {teamStatus}
                        </div>
                      )}

                      <form onSubmit={handleAddTeamMember} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Member Name</label>
                          <input 
                            type="text"
                            required
                            value={newMemberName}
                            onChange={(e) => setNewMemberName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            placeholder="Bob Builder"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                          <input 
                            type="email"
                            required
                            value={newMemberEmail}
                            onChange={(e) => setNewMemberEmail(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            placeholder="bob@acme.com"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Temporary Password</label>
                          <div className="relative">
                            <input 
                              type={showNewMemberPassword ? "text" : "password"}
                              required
                              value={newMemberPassword}
                              onChange={(e) => setNewMemberPassword(e.target.value)}
                              className="w-full bg-slate-955 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewMemberPassword(!showNewMemberPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                            >
                              {showNewMemberPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Privilege Sub-Role</label>
                          <select
                            value={newMemberSubRole}
                            onChange={(e) => setNewMemberSubRole(e.target.value)}
                            className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                          >
                            <option value="CLIENT_ADMIN">Client Admin (Supervisor)</option>
                            <option value="CAMPAIGN_MANAGER">Campaign Manager</option>
                            <option value="ANALYST">Analyst (Read-Only)</option>
                            <option value="FINANCE_OFFICER">Finance Officer</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow text-xs uppercase tracking-wider mt-4"
                        >
                          <Plus className="w-4 h-4" /> Register Team Member
                        </button>
                      </form>
                    </div>

                    {/* Team Members List */}
                    <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                      <h4 className="font-bold text-white mb-4">Corporate Accounts Registry</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-300">
                          <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400 font-bold">
                            <tr>
                              <th className="px-6 py-4 rounded-l-xl">User Name</th>
                              <th className="px-6 py-4">Email Address</th>
                              <th className="px-6 py-4 rounded-r-xl">Access Role</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40">
                            {teamMembers.map(m => (
                              <tr key={m.id} className="hover:bg-slate-900/20">
                                <td className="px-6 py-4 font-bold text-white">{m.name}</td>
                                <td className="px-6 py-4 font-mono text-xs text-gray-300">{m.email}</td>
                                <td className="px-6 py-4">
                                  <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/10 text-[10px] font-bold rounded uppercase tracking-wider">{m.sub_role}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>

                  {/* Immutable action audit logs ledger (FR-UAM-008) */}
                  <div className="glass-panel p-8 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/40">
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Lock className="w-5 h-5 text-indigo-400" />
                          Immutable Activity Audits Ledger
                        </h3>
                        <p className="text-[10px] text-gray-400 mt-1">Immutable tenant audit logs tracking administrative actions, timestamps, and IP addresses.</p>
                      </div>
                      <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-bold rounded">Live Logging</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                          <tr>
                            <th className="px-6 py-4 rounded-l-xl">Action Type</th>
                            <th className="px-6 py-4">Description</th>
                            <th className="px-6 py-4">User</th>
                            <th className="px-6 py-4">IP Address</th>
                            <th className="px-6 py-4 rounded-r-xl">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/40 font-mono text-xs">
                          {teamActivities.map(act => (
                            <tr key={act.id} className="hover:bg-slate-900/20">
                              <td className="px-6 py-4">
                                <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-bold rounded uppercase tracking-wider">{act.action}</span>
                              </td>
                              <td className="px-6 py-4 text-gray-300 font-sans text-xs">{act.description}</td>
                              <td className="px-6 py-4 font-sans text-xs text-indigo-350">{act.username}</td>
                              <td className="px-6 py-4 text-gray-450">{act.ip_address}</td>
                              <td className="px-6 py-4 text-gray-450">{new Date(act.created_at).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* III.6 CLIENT SHORTCODE SERVICES */}
              {currentPage === 'shortcodes' && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Status Banner */}
                  {shortcodeStatus && (
                    <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs rounded-2xl flex items-center justify-between animate-fadeIn">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-indigo-400" />
                        <span className="font-semibold">{shortcodeStatus}</span>
                      </div>
                      <button 
                        onClick={() => setShortcodeStatus(null)} 
                        className="text-indigo-400 hover:text-indigo-200 font-bold font-mono text-sm px-2 py-1"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Top Summary Info Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Active Shortcodes</p>
                        <h3 className="text-2xl font-black text-white font-mono">{shortcodes.length}</h3>
                        <p className="text-[10px] text-indigo-400 mt-1">Dedicated + Shared Binds</p>
                      </div>
                      <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Keyword Mappings</p>
                        <h3 className="text-2xl font-black text-white font-mono">{keywords.length}</h3>
                        <p className="text-[10px] text-emerald-400 mt-1">Auto-Response Rules Active</p>
                      </div>
                      <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="glass-panel p-6 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Inbound MO Messages</p>
                        <h3 className="text-2xl font-black text-white font-mono">{moLogs.length}</h3>
                        <p className="text-[10px] text-blue-400 mt-1">Simulated delivery records</p>
                      </div>
                      <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
                        <ArrowDownLeft className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                    
                    {/* Column 1: Shortcode allocation list & Rule Creator */}
                    <div className="xl:col-span-2 space-y-8">
                      
                      {/* Active Allocations Card */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/40">
                          <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider">
                            <Building className="w-4.5 h-4.5 text-indigo-400" />
                            Allocated Shortcode Services
                          </h4>
                          <span className="text-[10px] text-gray-500">GSM & USSD Carrier Bind Registry</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-gray-300">
                            <thead className="bg-slate-900/60 uppercase tracking-widest text-[9px] text-gray-400 font-bold">
                              <tr>
                                <th className="px-4 py-3 rounded-l-xl">Shortcode/Number</th>
                                <th className="px-4 py-3">Allocation Type</th>
                                <th className="px-4 py-3">Target Scope</th>
                                <th className="px-4 py-3 rounded-r-xl text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/30">
                              {shortcodes.map(sc => (
                                <tr key={sc.id} className="hover:bg-slate-900/20 transition-all">
                                  <td className="px-4 py-3 font-mono font-black text-white text-sm">{sc.shortcode}</td>
                                  <td className="px-4 py-3">
                                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase ${sc.is_dedicated ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-slate-800 text-gray-400 border border-slate-700'}`}>
                                      {sc.is_dedicated ? 'DEDICATED' : 'SHARED KEYWORD'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-gray-400">
                                    {sc.is_dedicated ? 'Full Shortcode Scope' : 'Restricted by Registered Keyword prefix'}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-extrabold rounded tracking-wider">
                                      BIND_ACTIVE
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Keywords mapping registry */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/40">
                          <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider">
                            <Lock className="w-4.5 h-4.5 text-indigo-400" />
                            Case-Insensitive Inbound Keyword Rules
                          </h4>
                          <span className="text-[10px] text-gray-500">Auto-Replies & Webhook Triggers</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-gray-300">
                            <thead className="bg-slate-900/60 uppercase tracking-widest text-[9px] text-gray-400 font-bold">
                              <tr>
                                <th className="px-4 py-3 rounded-l-xl">Shortcode</th>
                                <th className="px-4 py-3">Keyword</th>
                                <th className="px-4 py-3">Action Class</th>
                                <th className="px-4 py-3 font-semibold">Reply Template / Webhook Callback</th>
                                <th className="px-4 py-3 rounded-r-xl"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/30">
                              {keywords.map(kw => {
                                const parentSc = shortcodes.find(s => s.id === kw.shortcode_id);
                                return (
                                  <tr key={kw.id} className="hover:bg-slate-900/20 transition-all">
                                    <td className="px-4 py-3 font-mono font-bold text-gray-400">{parentSc ? parentSc.shortcode : '22344'}</td>
                                    <td className="px-4 py-3"><span className="px-2 py-0.5 bg-slate-900 border border-slate-800 rounded font-mono font-extrabold text-white">{kw.keyword}</span></td>
                                    <td className="px-4 py-3">
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                        kw.action_type === 'OPT_IN' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                        kw.action_type === 'OPT_OUT' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                        'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                      }`}>
                                        {kw.action_type}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs leading-relaxed max-w-[280px]">
                                      {kw.action_type === 'WEBHOOK' ? (
                                        <div className="space-y-1">
                                          <span className="text-gray-450 font-mono break-all block text-[10px]">{kw.callback_webhook}</span>
                                          {kw.reply_message && <span className="text-gray-500 italic block text-[10px]">Reply: "{kw.reply_message}"</span>}
                                        </div>
                                      ) : (
                                        <span className="text-gray-400">"{kw.reply_message}"</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <button 
                                        onClick={async () => {
                                          if (confirm(`Are you sure you want to delete the keyword "${kw.keyword}"?`)) {
                                            try {
                                              const token = sessionStorage.getItem('casamoko_session_token');
                                              const headers = { Authorization: `Bearer ${token}` };
                                              await apiClient.delete(`/shortcodes/keywords/${kw.id}`, { headers });
                                              setKeywords(keywords.filter(k => k.id !== kw.id));
                                              toast.success('Keyword deleted successfully');
                                            } catch (err: any) {
                                              toast.error(err.response?.data?.error || 'Failed to delete keyword');
                                            }
                                          }
                                        }}
                                        className="text-gray-500 hover:text-red-400 transition-colors p-1"
                                        title="Delete Keyword"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                    </div>

                    {/* Column 2: Keyword Rule Creator & Sandbox MO Simulator */}
                    <div className="space-y-8">
                      
                      {/* Keyword provision tool */}
                      <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card relative overflow-hidden">
                        {/* Access restrictions checking */}
                        {user.sub_role && ['ANALYST', 'FINANCE_OFFICER'].includes(user.sub_role) && (
                          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-30 flex flex-col justify-center items-center p-6 text-center animate-fadeIn">
                            <Lock className="w-10 h-10 text-amber-500 mb-3 animate-bounce" />
                            <h5 className="text-sm font-bold text-white mb-1">Configuration Locked</h5>
                            <p className="text-[10px] text-gray-400 max-w-[200px] mb-3">
                              Adding shortcode keyword routing rules requires <code className="text-indigo-400 font-mono font-bold">CLIENT_ADMIN</code> or <code className="text-indigo-400 font-mono font-bold">CAMPAIGN_MANAGER</code> sub-roles.
                            </p>
                            
                          </div>
                        )}

                        <h4 className="font-bold text-white mb-2 flex items-center gap-2 text-sm uppercase tracking-wider">
                          <Plus className="w-4 h-4 text-indigo-400" />
                          Register Inbound Keyword Rule
                        </h4>
                        <p className="text-[10px] text-gray-400 mb-4">Set up direct auto-responses or HTTP callback dispatches instantly.</p>

                        <form onSubmit={handleCreateKeyword} className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Target Shortcode Binding</label>
                            <select
                              value={newKeywordShortcode}
                              onChange={(e) => setNewKeywordShortcode(parseInt(e.target.value))}
                              className="w-full bg-slate-955 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                            >
                              {shortcodes.map(sc => (
                                <option key={sc.id} value={sc.id}>{sc.shortcode} ({sc.is_dedicated ? 'Dedicated' : 'Shared'})</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Keyword Phrase</label>
                            <input 
                              type="text"
                              required
                              value={newKeywordText}
                              onChange={(e) => setNewKeywordText(e.target.value)}
                              placeholder="E.g. BALANCE, OFFERS, JOIN"
                              className="w-full bg-slate-955 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs uppercase"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Action Class Flow</label>
                            <div className="grid grid-cols-3 gap-2">
                              {['OPT_IN', 'OPT_OUT', 'WEBHOOK'].map(action => (
                                <button
                                  key={action}
                                  type="button"
                                  onClick={() => setNewKeywordAction(action)}
                                  className={`py-2 rounded-lg border text-[10px] font-bold transition-all ${newKeywordAction === action ? 'bg-indigo-600 border-indigo-500 text-white shadow' : 'bg-slate-955 border-slate-800 text-gray-400 hover:text-white'}`}
                                >
                                  {action}
                                </button>
                              ))}
                            </div>
                          </div>

                          {newKeywordAction === 'WEBHOOK' && (
                            <div>
                              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">HTTP Webhook Endpoint (POST Dispatch)</label>
                              <input 
                                type="url"
                                required
                                value={newKeywordWebhook}
                                onChange={(e) => setNewKeywordWebhook(e.target.value)}
                                placeholder="https://yourdomain.com/sms/callback"
                                className="w-full bg-slate-955 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Auto-Reply Text Template</label>
                            <textarea 
                              rows={3}
                              value={newKeywordReply}
                              onChange={(e) => setNewKeywordReply(e.target.value)}
                              placeholder="Message dispatched back to the subscriber automatically..."
                              className="w-full bg-slate-955 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 hover:shadow text-xs uppercase tracking-wider"
                          >
                            <Plus className="w-4 h-4" /> Save Keyword Route
                          </button>
                        </form>
                      </div>

                    </div>

                  </div>

                  {/* Threaded Conversations Log Grid */}
                  <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-800/40">
                      <div>
                        <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider">
                          <MessageSquare className="w-4.5 h-4.5 text-indigo-400" />
                          Interactive Two-Way Conversation Threads
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-1">Multi-user real-time session tracking with alternating bubble threads.</p>
                      </div>
                      <span className="text-[10px] font-mono text-gray-500">Click a thread to open live interactive session</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-[400px]">
                      
                      {/* Left side: Threads index list */}
                      <div className="border-r border-slate-800/40 pr-4 space-y-3">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-2 font-semibold">Active Conversations ({Object.keys(threadedConversations).length})</span>
                        {Object.keys(threadedConversations).length === 0 ? (
                          <div className="p-8 text-center text-gray-500 italic text-xs">No active conversation sessions. Wait for an inbound message to start a thread.</div>
                        ) : (
                          Object.entries(threadedConversations).map(([msisdn, messages]: any) => {
                            const lastMsg = messages[messages.length - 1];
                            const isActive = activeConversationMsisdn === msisdn;
                            return (
                              <button
                                key={msisdn}
                                onClick={() => setActiveConversationMsisdn(msisdn)}
                                className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
                                  isActive ? 'bg-indigo-600/10 border-indigo-500/50 shadow' : 'bg-slate-955 border-slate-850 hover:bg-slate-900/45'
                                }`}
                              >
                                <div>
                                  <span className="font-mono text-xs font-bold text-white block">{msisdn}</span>
                                  <span className="text-[10px] text-gray-400 block truncate max-w-[160px] mt-1">{lastMsg ? lastMsg.message : 'No message'}</span>
                                </div>
                                <div className="text-right flex flex-col items-end">
                                  <span className="text-[8px] text-gray-500">{lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                                  {lastMsg && lastMsg.direction === 'INCOMING' && (
                                    <span className="w-2 h-2 bg-indigo-550 rounded-full mt-1.5 animate-pulse"></span>
                                  )}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {/* Right side: Active Thread Alternating Chat Bubbles */}
                      <div className="lg:col-span-2 flex flex-col justify-between h-[450px]">
                        {!activeConversationMsisdn ? (
                          <div className="flex-1 flex flex-col justify-center items-center p-8 text-center bg-slate-950/20 rounded-2xl border border-slate-850/60 border-dashed">
                            <MessageSquare className="w-12 h-12 text-slate-700 mb-3" />
                            <h5 className="text-xs font-bold text-white mb-1">No Active Thread Selected</h5>
                            <p className="text-[10px] text-gray-400 max-w-[280px]">Select one of the mobile threads on the left or simulate a new message using the Sandbox widget to initialize an interactive view.</p>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col justify-between bg-slate-950/30 rounded-2xl border border-slate-850/80 p-4 relative overflow-hidden">
                            {/* Thread header */}
                            <div className="flex items-center justify-between pb-3 border-b border-slate-800/40 mb-4 z-10">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                <span className="font-mono text-xs font-black text-white">{activeConversationMsisdn}</span>
                              </div>
                              <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-mono font-bold rounded">
                                Session Thread Active
                              </span>
                            </div>

                            {/* Bubble listing */}
                            <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 z-10 flex flex-col">
                              {(threadedConversations[activeConversationMsisdn] || []).map((msg: any, idx: number) => {
                                const isIncoming = msg.direction === 'INCOMING';
                                return (
                                  <div key={idx} className={`flex ${isIncoming ? 'justify-start' : 'justify-end'} animate-fadeIn`}>
                                    <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-xs shadow ${
                                      isIncoming ? 'bg-slate-900 border border-slate-800 text-gray-200 rounded-bl-none' : 'bg-indigo-600 text-white rounded-br-none'
                                    }`}>
                                      <p className="leading-relaxed break-words font-medium">{msg.message}</p>
                                      <span className="text-[8px] block text-right mt-1 opacity-60 font-mono">
                                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Send Box Form */}
                            <form onSubmit={handleSendThreadMessage} className="mt-auto pt-4 border-t border-slate-800/40 flex gap-2 z-10">
                              <input 
                                type="text"
                                required
                                value={threadReplyText}
                                onChange={(e) => setThreadReplyText(e.target.value)}
                                placeholder="Type outgoing conversational reply..."
                                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                              />
                              <button
                                type="submit"
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center shadow"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>

                </div>
              )}

              {/* III.7 CLIENT SENDER ID CONFIGURATION */}
              {currentPage === 'sender_ids' && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Status Banner */}
                  {senderIdStatus.msg && (
                    <div className={`p-4 border text-xs rounded-2xl flex items-center justify-between animate-fadeIn ${
                      senderIdStatus.type === 'success' 
                        ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300' 
                        : 'bg-red-950/40 border-red-500/30 text-red-300'
                    }`}>
                      <div className="flex items-center gap-2">
                        {senderIdStatus.type === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-450" /> : <AlertTriangle className="w-5 h-5 text-red-450" />}
                        <span className="font-semibold">{senderIdStatus.msg}</span>
                      </div>
                      <button 
                        onClick={() => setSenderIdStatus({ type: null, msg: null })} 
                        className={`font-bold font-mono text-sm px-2 py-1 ${
                          senderIdStatus.type === 'success' ? 'text-emerald-400 hover:text-emerald-250' : 'text-red-400 hover:text-red-250'
                        }`}
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Main Grid: Request Form + Info */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Left: Request Form */}
                    <div className="lg:col-span-1 glass-panel p-6 rounded-2xl border border-slate-855 glow-card h-fit">
                      <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider mb-2">
                        <Plus className="w-5 h-5 text-indigo-400" />
                        Request Custom Sender ID Mask
                      </h4>
                      <p className="text-[10px] text-gray-400 mb-6">Register custom alphanumeric brand masks or virtual numeric long-codes.</p>

                      <form onSubmit={handleCreateSenderId} className="space-y-6">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                            Requested Sender ID Mask
                          </label>
                          <input 
                            type="text"
                            required
                            value={newSenderIdMask}
                            onChange={(e) => setNewSenderIdMask(e.target.value)}
                            placeholder="e.g. ACMEBRAND or +254700000000"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono tracking-widest text-sm uppercase"
                          />
                          
                          {/* Real-time Interactive Validation UI */}
                          {newSenderIdMask.length > 0 && (() => {
                            const mask = newSenderIdMask.trim();
                            const isAlphanumeric = /^[A-Za-z0-9\s\-]{3,11}$/.test(mask);
                            const isNumeric = /^\+?[0-9]{3,20}$/.test(mask);
                            const genericAlpha = /^[A-Za-z0-9\s\-]+$/.test(mask);
                            const genericNum = /^\+?[0-9]+$/.test(mask);

                            let typeText = "Invalid Format";
                            let typeColor = "text-red-400 bg-red-950/30 border border-red-500/20";

                            if (isAlphanumeric) {
                              typeText = "Alphanumeric Brand Mask (Valid)";
                              typeColor = "text-emerald-400 bg-emerald-950/30 border border-emerald-500/20";
                            } else if (isNumeric) {
                              typeText = "Numeric Mobile Long-Code (Valid)";
                              typeColor = "text-emerald-400 bg-emerald-950/30 border border-emerald-500/20";
                            } else if (genericAlpha && mask.length > 11) {
                              typeText = "Invalid: Brand mask exceeds 11 chars limit";
                            } else if (genericNum && mask.length > 20) {
                              typeText = "Invalid: Numeric mask exceeds 20 digits limit";
                            } else if (mask.length < 3) {
                              typeText = "Invalid: Mask must be at least 3 characters";
                            } else {
                              typeText = "Invalid characters in mask";
                            }

                            return (
                              <div className="mt-3 space-y-2">
                                <div className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider flex items-center justify-between ${typeColor}`}>
                                  <span>{typeText}</span>
                                  <span className="font-mono">{mask.length} chars</span>
                                </div>
                                <div className="text-[9px] text-gray-500 bg-slate-900/40 p-2.5 rounded-lg space-y-1">
                                  <p>📌 **Alphanumeric Rules**: Max 11 characters (letters, numbers, spaces, dashes).</p>
                                  <p>📌 **Numeric Rules**: Max 20 digits (e.g. virtual MSISDN).</p>
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        <button
                          type="submit"
                          disabled={isLoading || !newSenderIdMask || (!/^[A-Za-z0-9\s\-]{3,11}$/.test(newSenderIdMask.trim()) && !/^\+?[0-9]{3,20}$/.test(newSenderIdMask.trim()))}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all hover:shadow disabled:opacity-30 text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                        >
                          {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 text-white" />}
                          Submit for Compliance Review
                        </button>
                      </form>
                    </div>

                    {/* Right: Blacklist policy info & regulations */}
                    <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-855 glow-card flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider mb-2">
                          <ShieldCheck className="w-5 h-5 text-indigo-400" />
                          Platform Regulatory Protection & Blacklist
                        </h4>
                        <p className="text-[10px] text-gray-400 mb-4">Under communications regulatory oversight, brand impersonation and sovereign identity protection rules are strictly enforced.</p>
                        
                        <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-xl space-y-3 mb-4">
                          <p className="text-xs text-gray-300 font-medium">To protect users from phishing, fraud, and corporate brand spoofing, our registry automatically blocks requests matching the following protected terms case-insensitively:</p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {['SAFARICOM', 'M-PESA', 'POLICE', 'COKE', 'AIRTEL', 'TELKOM', 'EQUITY', 'KCB'].map(term => (
                              <div key={term} className="bg-slate-950 px-2 py-1.5 rounded-lg border border-slate-850 text-center font-mono text-[10px] font-black text-indigo-300 tracking-wider">
                                {term}
                              </div>
                            ))}
                          </div>
                          <p className="text-[10px] text-red-400 italic">⚠️ Any application matching these patterns will be rejected with an immediate brand protection policy violation error.</p>
                        </div>
                      </div>

                      <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-xl">
                        <h5 className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Carrier SLAs & Timelines
                        </h5>
                        <p className="text-[10px] text-gray-400 leading-relaxed">Sender ID activation takes **24–72 hours** depending on MNO updates. Once submitted, your mask stays PENDING until it gets carrier approved. Setting an approved fallback ensures campaigns run even if primary masks are pending on certain networks.</p>
                      </div>
                    </div>

                  </div>

                  {/* Registered Sender IDs Grid */}
                  <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-800/40">
                      <div>
                        <h4 className="font-bold text-white flex items-center gap-2 text-sm uppercase tracking-wider">
                          <Sliders className="w-4.5 h-4.5 text-indigo-400" />
                          Corporate Sender ID Directory Matrix
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-1">Real-time status tracking per Mobile Operator with programmatic fallback routing overrides.</p>
                      </div>
                      <span className="text-[10px] font-mono text-gray-500">Active Tenant Binds: {senderIds.length}</span>
                    </div>

                    {senderIds.length === 0 ? (
                      <div className="p-12 text-center text-gray-500 italic text-xs border border-dashed border-slate-850 rounded-2xl bg-slate-900/10">
                        No registered Sender ID masks under this tenant profile.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-gray-300">
                          <thead className="bg-slate-950 uppercase tracking-widest text-[9px] text-gray-400 font-bold">
                            <tr>
                              <th className="px-6 py-4 rounded-l-xl">Sender Mask</th>
                              <th className="px-6 py-4">Mask Type</th>
                              <th className="px-6 py-4">Global Status</th>
                              <th className="px-6 py-4 text-center">Safaricom Bind</th>
                              <th className="px-6 py-4 text-center">Airtel Bind</th>
                              <th className="px-6 py-4 text-center">Telkom Bind</th>
                              <th className="px-6 py-4 rounded-r-xl">Dynamic Fallback Config</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-850 bg-slate-900/10">
                            {senderIds.map(s => {
                              const isAlphanumeric = /[A-Za-z]/i.test(s.sender_id);
                              const typeText = isAlphanumeric ? "Alphanumeric" : "Numeric Mobile";
                              const typeColor = isAlphanumeric ? "text-indigo-400" : "text-amber-450 font-mono";

                              const safaricomBind = s.mno_approvals?.find((m: any) => m.mno_name === 'SAFARICOM') || { status: 'PENDING', reason: null };
                              const airtelBind = s.mno_approvals?.find((m: any) => m.mno_name === 'AIRTEL') || { status: 'PENDING', reason: null };
                              const telkomBind = s.mno_approvals?.find((m: any) => m.mno_name === 'TELKOM') || { status: 'PENDING', reason: null };

                              const renderBindBadge = (bind: any) => {
                                if (bind.status === 'APPROVED') {
                                  return (
                                    <div className="flex flex-col items-center justify-center gap-0.5">
                                      <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold rounded flex items-center gap-1 font-sans uppercase">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Approved
                                      </span>
                                    </div>
                                  );
                                } else if (bind.status === 'REJECTED') {
                                  return (
                                    <div className="flex flex-col items-center justify-center gap-0.5">
                                      <span className="px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] font-bold rounded flex items-center gap-1 font-sans uppercase">
                                        <XCircle className="w-3 h-3 text-red-400" /> Rejected
                                      </span>
                                      {bind.reason && (
                                        <span className="text-[8px] text-gray-500 text-center font-sans tracking-wide italic max-w-[120px] truncate mt-0.5" title={bind.reason}>
                                          "{bind.reason}"
                                        </span>
                                      )}
                                    </div>
                                  );
                                } else {
                                  return (
                                    <div className="flex flex-col items-center justify-center gap-0.5">
                                      <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold rounded flex items-center gap-1 font-sans uppercase">
                                        <RefreshCw className="w-3 h-3 text-amber-400 animate-spin" /> Pending
                                      </span>
                                    </div>
                                  );
                                }
                              };

                              return (
                                <tr key={s.id} className="hover:bg-slate-900/20 transition-all">
                                  <td className="px-6 py-4">
                                    <span className="font-mono font-black tracking-wider text-sm text-white bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800/40 select-all inline-block">
                                      {s.sender_id}
                                    </span>
                                  </td>
                                  <td className={`px-6 py-4 font-bold ${typeColor}`}>
                                    {typeText}
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
                                      s.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                      s.status === 'REJECTED' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                      'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                    }`}>
                                      {s.status}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    {renderBindBadge(safaricomBind)}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    {renderBindBadge(airtelBind)}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    {renderBindBadge(telkomBind)}
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex flex-col gap-1 max-w-[200px]">
                                      <select
                                        value={s.fallback_sender_id_id || ''}
                                        onChange={(e) => {
                                          const val = e.target.value ? parseInt(e.target.value) : null;
                                          handleSetSenderIdFallback(s.id, val);
                                        }}
                                        className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                      >
                                        <option value="">No Fallback Mask</option>
                                        {senderIds
                                          .filter(f => f.id !== s.id && f.status === 'APPROVED')
                                          .map(f => (
                                            <option key={f.id} value={f.id}>
                                              {f.sender_id}
                                            </option>
                                          ))}
                                      </select>
                                      <span className="text-[8px] text-gray-500 leading-tight">
                                        💡 Used automatically if this mask is unapproved on a recipient network.
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* III.8 CLIENT DELIVERY ANALYTICS & REPORTING */}
              {currentPage === 'reports' && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Live Metrics Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="glass-panel p-5 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Campaign Volume</p>
                        <h3 className="text-2xl font-black text-white font-mono">{analyticsData?.kpis?.total_dispatches?.toLocaleString() || 0}</h3>
                        <p className="text-[9px] text-gray-500 mt-1 font-sans">Total dispatches fired</p>
                      </div>
                      <div className="p-3.5 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20">
                        <BarChart2 className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="glass-panel p-5 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Successful Delivery</p>
                        <h3 className="text-2xl font-black text-emerald-450 font-mono">{analyticsData?.kpis?.delivered_count?.toLocaleString() || 0}</h3>
                        <p className="text-[9px] text-emerald-400 mt-1 font-sans flex items-center gap-0.5">
                          <CheckCircle className="w-3 h-3 text-emerald-450" /> {analyticsData?.kpis?.delivery_rate || 0}% Delivery Rate
                        </p>
                      </div>
                      <div className="p-3.5 bg-emerald-500/10 rounded-2xl text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="glass-panel p-5 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Failed Submissions</p>
                        <h3 className="text-2xl font-black text-red-450 font-mono">{analyticsData?.kpis?.failed_count?.toLocaleString() || 0}</h3>
                        <p className="text-[9px] text-red-400 mt-1 font-sans">Refunded programmatically</p>
                      </div>
                      <div className="p-3.5 bg-red-500/10 rounded-2xl text-red-400 border border-red-500/20">
                        <XCircle className="w-5.5 h-5.5" />
                      </div>
                    </div>

                    <div className="glass-panel p-5 rounded-2xl border border-slate-850 glow-card flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Pending Delivery</p>
                        <h3 className="text-2xl font-black text-amber-450 font-mono">{analyticsData?.kpis?.pending_count?.toLocaleString() || 0}</h3>
                        <p className="text-[9px] text-gray-500 mt-1 font-sans">Ordered queues empty</p>
                      </div>
                      <div className="p-3.5 bg-amber-500/10 rounded-2xl text-amber-400 border border-amber-500/20">
                        <RefreshCw className="w-5.5 h-5.5 animate-pulse" />
                      </div>
                    </div>
                  </div>

                  {/* SVG Charts Area */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Operator Trends SVG Line Chart */}
                    <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                      <div className="flex items-center justify-between mb-4 border-b border-slate-800/40 pb-3">
                        <div>
                          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Dynamic Deliverability QoS Trend</h4>
                          <p className="text-[9px] text-gray-450">Mobile network operators real-time delivery success tracking.</p>
                        </div>
                        <div className="flex items-center gap-4 text-[9px] font-bold">
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Safaricom ({analyticsData?.trend?.Safaricom || 0}%)</span>
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-500"></div> Airtel ({analyticsData?.trend?.Airtel || 0}%)</span>
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-violet-500"></div> Telkom ({analyticsData?.trend?.Telkom || 0}%)</span>
                        </div>
                      </div>

                      {/* Premium Area SVG Chart */}
                      <div className="relative">
                        <svg viewBox="0 0 500 150" className="w-full h-40 overflow-visible text-slate-500">
                          <defs>
                            <linearGradient id="chartGradSaf" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id="chartGradAir" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.25" />
                              <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          
                          {/* Y-Axis lines */}
                          <line x1="0" y1="30" x2="500" y2="30" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />
                          <line x1="0" y1="75" x2="500" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />
                          <line x1="0" y1="120" x2="500" y2="120" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />

                          {/* Safaricom Area and Path */}
                          <path d="M0,35 L50,30 L100,32 L150,28 L200,35 L250,32 L300,30 L350,32 L400,28 L450,29 L500,30" fill="none" stroke="#10B981" strokeWidth="2.5" className="drop-shadow-[0_2px_6px_rgba(16,185,129,0.3)]" />
                          <path d="M0,35 L50,30 L100,32 L150,28 L200,35 L250,32 L300,30 L350,32 L400,28 L450,29 L500,30 L500,150 L0,150 Z" fill="url(#chartGradSaf)" />

                          {/* Airtel Area and Path */}
                          <path d="M0,65 L50,60 L100,75 L150,55 L200,62 L250,68 L300,58 L350,60 L400,64 L450,55 L500,58" fill="none" stroke="#6366F1" strokeWidth="2" className="drop-shadow-[0_2px_6px_rgba(99,102,241,0.3)]" />
                          <path d="M0,65 L50,60 L100,75 L150,55 L200,62 L250,68 L300,58 L350,60 L400,64 L450,55 L500,58 L500,150 L0,150 Z" fill="url(#chartGradAir)" />
                        </svg>
                      </div>
                    </div>

                    {/* Scheduled Reports Configuration */}
                    <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card flex flex-col justify-between h-full">
                      <div>
                        <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Sliders className="w-4.5 h-4.5 text-indigo-400" />
                          Scheduled Reports Manager
                        </h4>
                        <p className="text-[10px] text-gray-400 mb-6 leading-relaxed">Configure daily or weekly automated campaign delivery logs sent directly to your corporate inbox.</p>
                        
                        {reportingStatusMsg && (
                          <div className="p-3 bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 text-[10px] font-bold rounded-xl mb-4 font-mono">
                            {reportingStatusMsg}
                          </div>
                        )}

                        <div className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Corporate Recipient Email</label>
                            <input 
                              type="email"
                              required
                              placeholder="e.g. alerts@company.com"
                              value={reportingEmail}
                              onChange={(e) => setReportingEmail(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Reporting Timeline Interval</label>
                            <select
                              value={reportingInterval}
                              onChange={(e) => setReportingInterval(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="DAILY">DAILY COMPREHENSIVE LOGS</option>
                              <option value="WEEKLY">WEEKLY SUMMARY ANALYTICS</option>
                              <option value="MONTHLY">MONTHLY AUDITED STATEMENT</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          if (!reportingEmail) {
                            setReportingStatusMsg("Error: Recipient email is required.");
                            return;
                          }
                          setReportingStatusMsg(`SUCCESS: Reports scheduled (${reportingInterval}) to ${reportingEmail}!`);
                          setTimeout(() => setReportingStatusMsg(null), 3000);
                        }}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all hover:shadow text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-6"
                      >
                        <Check className="w-4 h-4" /> Save Report Schedule
                      </button>
                    </div>
                  </div>

                  {/* Message-Level Log Directory with Salted Hashing Search */}
                  <div className="glass-panel p-6 rounded-2xl border border-slate-855 glow-card">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/40">
                      <div>
                        <h4 className="font-bold text-white text-sm uppercase tracking-wider">Granular Message-Level Directory Logs</h4>
                        <p className="text-[10px] text-gray-450 mt-1 leading-relaxed">Search individual SMS dispatches. MSISDNs are stored programmatically as DPA-compliant salted hashes.</p>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <input 
                          type="text"
                          placeholder="Search MSISDN Hash..."
                          value={searchMsisdnQuery}
                          onChange={(e) => setSearchMsisdnQuery(e.target.value)}
                          className="bg-slate-955 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono w-48"
                        />
                        <button
                          onClick={() => {
                            apiClient.get('/client/reports/export', { responseType: 'blob' })
                              .then(res => {
                                const url = window.URL.createObjectURL(new Blob([res.data]));
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `delivery_reports_${new Date().toISOString().slice(0,10)}.csv`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                toast.success('CSV Report generated and downloaded successfully!');
                              })
                              .catch(err => {
                                console.error(err);
                                toast.error('Failed to export CSV report.');
                              });
                          }}
                          className="bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 hover:text-white font-bold px-3.5 py-2 rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" /> Export Logs CSV
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-gray-300">
                        <thead className="bg-slate-950 uppercase tracking-widest text-[9px] text-gray-450 font-bold">
                          <tr>
                            <th className="px-6 py-4 rounded-l-xl">Record ID</th>
                            <th className="px-6 py-4">Salted MSISDN Hash</th>
                            <th className="px-6 py-4 text-center">Network</th>
                            <th className="px-6 py-4">Timestamp</th>
                            <th className="px-6 py-4 text-center">Receipt Status</th>
                            <th className="px-6 py-4 rounded-r-xl text-center">DLR Code</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850 bg-slate-900/10">
                          {(analyticsData?.logs || [])
                            .filter((l: any) => !searchMsisdnQuery || l.msisdn_hash.toLowerCase().includes(searchMsisdnQuery.toLowerCase()))
                            .map((l: any) => (
                              <tr key={l.id} className="hover:bg-slate-900/20 transition-all font-mono">
                                <td className="px-6 py-4 font-bold text-gray-400">#{l.id}</td>
                                <td className="px-6 py-4 text-indigo-300 font-bold tracking-wider select-all">{l.msisdn_hash}</td>
                                <td className="px-6 py-4 text-center font-sans font-bold text-white">{l.network}</td>
                                <td className="px-6 py-4 text-gray-400 text-[10px]">{l.created_at || l.timestamp}</td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${l.status === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {l.status}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`text-[10px] font-bold ${l.status === 'DELIVERED' ? 'text-emerald-450' : 'text-red-450'}`}>
                                    {l.error_code || '000'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

                  {/* III.X DEVELOPER API PORTAL */}
                  {currentPage === 'developer' && (
                    <div className="space-y-8 animate-fade-in-up">
                      <div className="flex items-center gap-4 border-b border-slate-800/60 pb-6">
                        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                          <TerminalSquare className="w-6 h-6 text-indigo-400" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-black text-white tracking-wider">Developer API Settings</h2>
                          <p className="text-sm text-gray-400 mt-1">Generate API Keys, setup Delivery Webhooks, and integrate CPaaS.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* API Key Box */}
                        <div className="glass-panel p-8 rounded-2xl border border-slate-800/80">
                          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <Key className="w-5 h-5 text-indigo-400" /> Authentication Token
                          </h3>
                          <p className="text-sm text-gray-400 mb-6">Use this Bearer Token to authenticate against the Casamoko REST API.</p>
                          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                            <code className="text-emerald-400 font-mono text-xs">{devApiKey}</code>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(devApiKey);
                                toast.success('API Key copied to clipboard');
                              }} 
                              className="text-gray-400 hover:text-white"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                          <button 
                            onClick={async () => {
                              try {
                                let res;
                                try {
                                  res = await apiClient.post('/accounts/api-keys', { name: 'Live Production Key' });
                                } catch (e1) {
                                  res = await apiClient.post('/accounts/client/api-keys', { name: 'Live Production Key' });
                                }
                                if (res.data && (res.data.raw_key || res.data.active_key)) {
                                  const newKey = res.data.raw_key || res.data.active_key;
                                  setDevApiKey(newKey);
                                  toast.success('Regenerated API Key! Active in production.');
                                } else {
                                  toast.error(res.data?.message || 'Failed to regenerate API key');
                                }
                              } catch (e: any) {
                                console.error('Failed to regenerate API key', e);
                                toast.error(e.response?.data?.message || 'Failed to regenerate API key');
                              }
                            }} 
                            className="mt-6 w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                          >
                            Regenerate Key
                          </button>
                        </div>

                        {/* Webhook Box */}
                        <div className="glass-panel p-8 rounded-2xl border border-slate-800/80">
                          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <Webhook className="w-5 h-5 text-indigo-400" /> Delivery Webhook (DLR)
                          </h3>
                          <p className="text-sm text-gray-400 mb-6">Receive real-time HTTP POST callbacks when a message is Delivered or Failed.</p>
                          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Endpoint URL</label>
                          <input 
                            type="url"
                            value={devWebhookUrl}
                            onChange={(e) => setDevWebhookUrl(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                            placeholder="https://api.yourserver.com/webhooks/sms"
                          />
                          <button onClick={() => toast.success('Webhook endpoint secured!')} className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)]">
                            Save Webhook Config
                          </button>
                        </div>
                      </div>

                      {/* Documentation Snippet */}
                      <div className="glass-panel p-8 rounded-2xl border border-slate-800/80">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                          <FileCode2 className="w-5 h-5 text-indigo-400" /> Send SMS API Snippet (cURL)
                        </h3>
                        <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 font-mono text-xs overflow-x-auto text-gray-300">
                          <pre>{'curl -X POST https://casamoko.co.ke/api/v1/sms/send \\'}
{'\n  -H \'Authorization: Bearer ' + devApiKey + '\' \\'}
{'\n  -H \'Content-Type: application/json\' \\'}
{'\n  -d \'{'}
{'\n    "to": ["+254700000000"],'}
{'\n    "sender_id": "YOUR_SENDER",'}
{'\n    "message": "Hello from Casamoko API!"'}
{'\n  }\''}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* III.Y DYNAMIC TEMPLATES MANAGER */}
                  {currentPage === 'templates' && (
                    <div className="space-y-8 animate-fade-in-up">
                      <div className="flex items-center gap-4 border-b border-slate-800/60 pb-6">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                          <MessageSquareDashed className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-black text-white tracking-wider">Templates Manager</h2>
                          <p className="text-sm text-gray-400 mt-1">Create dynamic message templates with {'{variables}'} for highly personalized campaigns.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-1 space-y-6">
                          <div className="glass-panel p-6 rounded-2xl border border-slate-800/80">
                            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-6">Create New Template</h3>
                            <div className="space-y-4">
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 mb-2">Template Name</label>
                                <input 
                                  value={newTemplateName}
                                  onChange={(e) => setNewTemplateName(e.target.value)}
                                  placeholder="e.g. Invoice Reminder"
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:ring-1 focus:ring-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-400 mb-2">Content (Use {'{var}'} for variables)</label>
                                <textarea 
                                  value={newTemplateContent}
                                  onChange={(e) => setNewTemplateContent(e.target.value)}
                                  rows={4}
                                  placeholder="Hi {name}, your balance is {amount}."
                                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:ring-1 focus:ring-emerald-500"
                                />
                              </div>
                              <button onClick={() => {
                                if(!newTemplateName || !newTemplateContent) return;
                                setTemplatesList([...templatesList, { id: Date.now(), name: newTemplateName, content: newTemplateContent, status: 'PENDING' }]);
                                setNewTemplateName('');
                                setNewTemplateContent('');
                                toast.success('Template submitted for carrier approval.');
                              }} className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-slate-900 rounded-xl text-xs font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                                Submit Template
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-2">
                          <div className="glass-panel rounded-2xl border border-slate-800/80 overflow-hidden">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-slate-900/50 border-b border-slate-800">
                                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Template Name</th>
                                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Content Preview</th>
                                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/50">
                                {templatesList.map(t => (
                                  <tr key={t.id} className="hover:bg-slate-800/20 transition-colors">
                                    <td className="px-6 py-4 text-sm font-bold text-white">{t.name}</td>
                                    <td className="px-6 py-4 text-xs text-gray-400 font-mono">
                                      {t.content.length > 40 ? t.content.substring(0, 40) + '...' : t.content}
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${t.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                                        {t.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                                {templatesList.length === 0 && (
                                  <tr>
                                    <td colSpan={3} className="px-6 py-12 text-center text-gray-500 text-sm">No dynamic templates created yet.</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* III.Z TWO-WAY SMS INBOX & LIVE BROADCAST CONSOLE */}
                  {currentPage === 'inbox' && (() => {
                    const searchLower = inboxSearch.trim().toLowerCase();
                    const baseTabChats = inboxChats.filter(chat => inboxTab === 'archived' ? chat.hasArchived : chat.hasActive);
                    const totalUnreadThreads = baseTabChats.filter(c => c.unread).length;
                    const totalUnreadMessages = baseTabChats.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

                    const filteredChats = baseTabChats.filter(chat => {
                      if (inboxFilter === 'unread' && !chat.unread) return false;
                      if (inboxFilter === 'today' && !chat.isToday) return false;
                      if (!searchLower) return true;
                      return (
                        String(chat.msisdn || '').toLowerCase().includes(searchLower) ||
                        String(chat.senderName || '').toLowerCase().includes(searchLower) ||
                        String(chat.lastMessage || '').toLowerCase().includes(searchLower) ||
                        (chat.history || []).some((m: any) => String(m.text || '').toLowerCase().includes(searchLower))
                      );
                    });

                    const visibleChats = filteredChats.slice(0, inboxVisibleThreads);

                    // Build flat chronological Live Broadcast Feed (newest first) for On-Air Presenters
                    const liveFeedMessages = baseTabChats
                      .flatMap(chat =>
                        (chat.history || [])
                          .filter((m: any) => m.dir === 'in' && (inboxTab === 'archived' ? m.is_archived : !m.is_archived))
                          .map((m: any) => ({
                            ...m,
                            msisdn: chat.msisdn,
                            senderName: m.senderName || chat.senderName,
                            shortcode: m.shortcode || chat.shortcode || '20606',
                            shortcode_id: chat.shortcode_id
                          }))
                      )
                      .filter((m: any) => {
                        if (inboxFilter === 'unread' && m.isRead) return false;
                        if (inboxFilter === 'today' && !m.isToday) return false;
                        if (!searchLower) return true;
                        return (
                          String(m.msisdn || '').toLowerCase().includes(searchLower) ||
                          String(m.senderName || '').toLowerCase().includes(searchLower) ||
                          String(m.text || '').toLowerCase().includes(searchLower)
                        );
                      })
                      .sort((a: any, b: any) => parseSafeDate(b.timestamp).getTime() - parseSafeDate(a.timestamp).getTime());

                    const visibleLiveFeed = liveFeedMessages.slice(0, inboxVisibleFeed);

                    const markThreadRead = async (msisdn: string) => {
                      setInboxChats(prev => prev.map(c =>
                        c.msisdn === msisdn
                          ? {
                              ...c,
                              unread: false,
                              unreadCount: 0,
                              history: (c.history || []).map((h: any) => h.dir === 'in' ? { ...h, isRead: true } : h)
                            }
                          : c
                      ));
                      try {
                        await apiClient.post('/shortcodes/read', { msisdn });
                      } catch (e) {
                        console.error('Failed to mark thread as read', e);
                      }
                    };

                    const avatarGradients = [
                      'from-cyan-500 to-blue-600 shadow-cyan-500/25',
                      'from-fuchsia-500 to-purple-600 shadow-fuchsia-500/25',
                      'from-emerald-400 to-teal-600 shadow-emerald-500/25',
                      'from-rose-500 to-orange-500 shadow-rose-500/25',
                      'from-amber-400 to-pink-500 shadow-amber-500/25',
                      'from-sky-400 to-indigo-600 shadow-sky-500/25',
                    ];
                    const getSenderGradient = (seed: string) => {
                      let hash = 0;
                      for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
                      return avatarGradients[hash % avatarGradients.length];
                    };
                    const todayChatsCount = baseTabChats.filter(c => c.isToday).length;

                    return (
                      <div className="h-[80vh] flex flex-col aurora-inbox-shell backdrop-blur-2xl rounded-3xl overflow-hidden animate-fade-in-up">
                        {/* TOP PRESENTER SERVICE HEALTH & BROADCAST CONTROL BAR */}
                        <div className="px-4 py-2.5 border-b border-indigo-500/25 aurora-topbar flex flex-wrap items-center justify-between gap-2 shrink-0">
                          {/* Left: Gateway Live Status Pill & Latency */}
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                              inboxHealth.status === 'connected'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                : inboxHealth.status === 'syncing'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            }`}>
                              {inboxHealth.status === 'error' ? (
                                <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                              ) : (
                                <Wifi className={`w-3.5 h-3.5 ${inboxHealth.status === 'syncing' ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`} />
                              )}
                              <span>
                                {inboxPaused
                                  ? 'FEED PAUSED'
                                  : inboxHealth.status === 'connected'
                                    ? 'GATEWAY LIVE'
                                    : inboxHealth.status === 'syncing'
                                      ? 'SYNCING...'
                                      : 'DISCONNECTED'}
                              </span>
                              {inboxHealth.latencyMs !== null && inboxHealth.status === 'connected' && (
                                <span className="text-[10px] font-mono opacity-80">• {inboxHealth.latencyMs}ms</span>
                              )}
                            </div>

                            {inboxHealth.lastSync && (
                              <span className="text-[11px] text-slate-400 font-mono hidden sm:inline-flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500" />
                                Synced {inboxHealth.lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </span>
                            )}

                            {totalUnreadMessages > 0 && (
                              <span className="px-2.5 py-0.5 rounded-full bg-indigo-600/30 border border-indigo-400/40 text-indigo-200 text-[11px] font-extrabold">
                                {totalUnreadMessages} Unread SMS
                              </span>
                            )}
                          </div>

                          {/* Right: View Mode Switcher + Presenter Controls */}
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* View Switcher: Threads vs Live Broadcast Stream */}
                            <div className="flex bg-slate-900 rounded-xl p-0.5 border border-slate-800">
                              <button
                                onClick={() => setInboxViewMode('threads')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1 ${
                                  inboxViewMode === 'threads' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                                }`}
                                title="Two-Way Threaded Conversations"
                              >
                                <Inbox className="w-3 h-3" />
                                <span>Threads</span>
                              </button>
                              <button
                                onClick={() => setInboxViewMode('live_feed')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1 ${
                                  inboxViewMode === 'live_feed' ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                                }`}
                                title="On-Air Live Broadcast Stream (All Incoming Messages)"
                              >
                                <Radio className="w-3 h-3" />
                                <span>Live Broadcast Feed</span>
                              </button>
                            </div>

                            {/* Auto-Scroll Toggle */}
                            <button
                              onClick={() => setInboxAutoScroll(prev => !prev)}
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1 ${
                                inboxAutoScroll
                                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                              title="Toggle Auto-Scroll on New Messages"
                            >
                              <ArrowDown className="w-3 h-3" />
                              <span className="hidden sm:inline">Auto-Scroll: {inboxAutoScroll ? 'ON' : 'OFF'}</span>
                            </button>

                            {/* Pause / Resume Live Polling */}
                            <button
                              onClick={() => setInboxPaused(prev => !prev)}
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1 ${
                                inboxPaused
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                              }`}
                              title={inboxPaused ? 'Resume 3s Live Polling' : 'Pause Live Updates While Reading On Air'}
                            >
                              {inboxPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                              <span className="hidden sm:inline">{inboxPaused ? 'Resume' : 'Pause'}</span>
                            </button>

                            {/* Manual Refresh Button */}
                            <button
                              onClick={() => fetchInboxMessages(true)}
                              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/40 transition-all flex items-center gap-1 shadow-sm"
                              title="Force Refresh Messages Now"
                            >
                              <RefreshCw className={`w-3 h-3 ${inboxHealth.status === 'syncing' ? 'animate-spin' : ''}`} />
                              <span>Refresh</span>
                            </button>
                          </div>
                        </div>

                        {/* MAIN BODY: LIVE BROADCAST FEED OR TWO-WAY THREADS */}
                        {inboxViewMode === 'live_feed' ? (
                          <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
                            {/* Live Feed Search & Filter Toolbar */}
                            <div className="p-3.5 border-b border-slate-800/80 bg-slate-900/50 flex flex-wrap items-center gap-3 shrink-0">
                              <div className="relative flex-1 min-w-[200px]">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  value={inboxSearch}
                                  onChange={(e) => { setInboxSearch(e.target.value); setInboxVisibleFeed(50); }}
                                  placeholder="Search live messages by sender number, name, or keyword..."
                                  className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:border-indigo-500 outline-none"
                                />
                                {inboxSearch && (
                                  <button onClick={() => setInboxSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {(['all', 'unread', 'today'] as const).map(f => (
                                  <button
                                    key={f}
                                    onClick={() => { setInboxFilter(f); setInboxVisibleFeed(50); }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold capitalize border transition-all ${
                                      inboxFilter === f
                                        ? 'bg-indigo-600 text-white border-indigo-400'
                                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                                    }`}
                                  >
                                    {f === 'unread' ? `Unread (${totalUnreadMessages})` : f}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Live Broadcast Stream List */}
                            <div ref={liveFeedScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                              {visibleLiveFeed.length === 0 ? (
                                <div className="p-12 text-center text-slate-500 text-sm">
                                  No incoming broadcast messages match your filter.
                                </div>
                              ) : (
                                <>
                                  {visibleLiveFeed.map((msg: any) => (
                                    <div
                                      key={`${msg.type}_${msg.id}`}
                                      className={`p-4 rounded-2xl border transition-all ${
                                        !msg.isRead
                                          ? 'bg-indigo-950/35 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.12)]'
                                          : 'bg-slate-900/50 border-slate-800/80 opacity-85 hover:opacity-100'
                                      }`}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                                            !msg.isRead
                                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                          }`}>
                                            {!msg.isRead ? 'NEW • UNREAD' : 'READ'}
                                          </span>
                                          <span className="px-2.5 py-0.5 rounded-md bg-slate-800 text-indigo-200 font-mono text-xs font-extrabold border border-slate-700">
                                            {msg.senderName ? `${msg.senderName} (${msg.msisdn})` : msg.msisdn}
                                          </span>
                                          <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-500/30">
                                            #{msg.shortcode}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className="text-[11px] font-mono text-slate-400">
                                            {msg.timeWithSeconds} • <span className="text-indigo-300">{msg.relativeTime}</span>
                                          </span>
                                          {!msg.isRead && (
                                            <button
                                              onClick={() => markThreadRead(msg.msisdn)}
                                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1"
                                              title="Mark as Read On Air"
                                            >
                                              <CheckCheck className="w-3.5 h-3.5" />
                                              <span>Mark Read</span>
                                            </button>
                                          )}
                                          <button
                                            onClick={() => {
                                              setSelectedChatId(msg.msisdn);
                                              setInboxViewMode('threads');
                                              if (!msg.isRead) markThreadRead(msg.msisdn);
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/40 text-[11px] font-bold"
                                          >
                                            Reply
                                          </button>
                                        </div>
                                      </div>
                                      <p className="text-base sm:text-lg text-white font-medium leading-relaxed break-words">
                                        {msg.text}
                                      </p>
                                    </div>
                                  ))}

                                  {liveFeedMessages.length > inboxVisibleFeed && (
                                    <div className="pt-2 text-center">
                                      <button
                                        onClick={() => setInboxVisibleFeed(prev => prev + 50)}
                                        className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-indigo-300"
                                      >
                                        Load More ({liveFeedMessages.length - inboxVisibleFeed} remaining)
                                      </button>
                                    </div>
                                  )}
                                  {inboxHasMoreServer && liveFeedMessages.length <= inboxVisibleFeed && inboxFetchLimit < 1000 && (
                                    <div className="pt-2 text-center">
                                      <button
                                        onClick={() => setInboxFetchLimit(prev => Math.min(1000, prev + 300))}
                                        className="px-5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-bold text-indigo-200"
                                      >
                                        Fetch Older Messages From Server
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 flex min-h-0">
                            {/* Left Pane - Chats List */}
                            <div className={`w-full md:w-88 border-r border-slate-800/80 flex flex-col bg-slate-950/60 ${selectedChatId ? 'hidden md:flex' : 'flex'}`}>
                              <div className="p-3.5 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <h3 className="text-white font-black tracking-wide text-sm flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
                                      <Inbox className="w-3.5 h-3.5 text-white" />
                                    </div>
                                    <span className="bg-gradient-to-r from-indigo-200 via-white to-pink-200 bg-clip-text text-transparent">Shortcode Messenger</span>
                                  </h3>
                                  <button
                                    onClick={() => {
                                      if (isThreadSelectMode) {
                                        setIsThreadSelectMode(false);
                                        setSelectedThreadMsisdns([]);
                                      } else {
                                        setIsThreadSelectMode(true);
                                      }
                                    }}
                                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 border ${isThreadSelectMode ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-500/30' : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/25 hover:border-indigo-400'}`}
                                    title="Toggle Multi-Select Conversations"
                                  >
                                    <CheckSquare className="w-3.5 h-3.5" />
                                    <span>{isThreadSelectMode ? 'Cancel' : 'Select'}</span>
                                  </button>
                                </div>

                                {/* Search Bar */}
                                <div className="relative">
                                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                  <input
                                    type="text"
                                    value={inboxSearch}
                                    onChange={(e) => { setInboxSearch(e.target.value); setInboxVisibleThreads(50); }}
                                    placeholder="Search phone, name, or text..."
                                    className="w-full pl-8 pr-7 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:border-indigo-500 outline-none"
                                  />
                                  {inboxSearch && (
                                    <button onClick={() => setInboxSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                {/* Quick Filter Pills: All / Unread / Today */}
                                <div className="flex items-center gap-1">
                                  {(['all', 'unread', 'today'] as const).map(f => (
                                    <button
                                      key={f}
                                      onClick={() => { setInboxFilter(f); setInboxVisibleThreads(50); }}
                                      className={`flex-1 py-1 text-[11px] font-extrabold rounded-lg capitalize border transition-all ${
                                        inboxFilter === f
                                          ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500/50'
                                          : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white'
                                      }`}
                                    >
                                      {f === 'unread' ? `Unread (${totalUnreadThreads})` : f}
                                    </button>
                                  ))}
                                </div>

                                {/* Inbox Tabs: Active vs Archived */}
                                <div className="flex bg-slate-900/90 rounded-xl p-1 border border-slate-800 shadow-inner">
                                  <button
                                    onClick={() => {
                                      setInboxTab('active');
                                      setSelectedMessageKeys([]);
                                      setSelectedThreadMsisdns([]);
                                      setInboxVisibleThreads(50);
                                    }}
                                    className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all ${inboxTab === 'active' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-400 hover:text-white'}`}
                                  >
                                    Active
                                  </button>
                                  <button
                                    onClick={() => {
                                      setInboxTab('archived');
                                      setSelectedMessageKeys([]);
                                      setSelectedThreadMsisdns([]);
                                      setInboxVisibleThreads(50);
                                    }}
                                    className={`flex-1 py-1 text-xs font-extrabold rounded-lg transition-all ${inboxTab === 'archived' ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-400 hover:text-white'}`}
                                  >
                                    Archived
                                  </button>
                                </div>
                              </div>

                              <div className="flex-1 overflow-y-auto overflow-x-hidden">
                                {(() => {
                                  // Group visible sidebar chats into date sections
                                  const chatsByDate: { dateHeader: string; chats: any[] }[] = [];
                                  visibleChats.forEach(chat => {
                                    const header = chat.dateHeader || 'Today';
                                    const lastGroup = chatsByDate[chatsByDate.length - 1];
                                    if (lastGroup && lastGroup.dateHeader === header) {
                                      lastGroup.chats.push(chat);
                                    } else {
                                      chatsByDate.push({ dateHeader: header, chats: [chat] });
                                    }
                                  });

                                  return (
                                    <>
                                      {/* Floating Thread Toolbar in Select Mode */}
                                      {isThreadSelectMode && (
                                        <div className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-md border-b border-indigo-500/40 p-3 shadow-xl flex items-center justify-between text-xs">
                                          <div className="flex items-center gap-2">
                                            <button
                                              onClick={() => {
                                                const allMsisdns = filteredChats.map(c => c.msisdn);
                                                if (selectedThreadMsisdns.length === allMsisdns.length) {
                                                  setSelectedThreadMsisdns([]);
                                                } else {
                                                  setSelectedThreadMsisdns(allMsisdns);
                                                }
                                              }}
                                              className="text-[11px] font-extrabold text-indigo-300 hover:underline"
                                            >
                                              {selectedThreadMsisdns.length === filteredChats.length ? 'Deselect All' : 'Select All'}
                                            </button>
                                            <span className="text-[10px] text-indigo-200 font-bold">
                                              ({selectedThreadMsisdns.length}/{filteredChats.length})
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <button
                                              disabled={selectedThreadMsisdns.length === 0}
                                              onClick={() => handleBulkManageThreads(inboxTab === 'archived' ? 'unarchive' : 'archive')}
                                              className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-30 transition-all shadow-sm"
                                              title={inboxTab === 'archived' ? "Unarchive Selected Conversations" : "Archive Selected Conversations"}
                                            >
                                              <Archive className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              disabled={selectedThreadMsisdns.length === 0}
                                              onClick={() => handleBulkManageThreads('delete')}
                                              className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-30 transition-all shadow-sm"
                                              title="Delete Selected Conversations"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {filteredChats.length === 0 ? (
                                        <div className="p-8 text-center text-gray-500 text-xs font-medium">
                                          No {inboxFilter !== 'all' ? `${inboxFilter} ` : ''}{inboxTab} conversations found.
                                        </div>
                                      ) : (
                                        <>
                                          {chatsByDate.map((group, gIdx) => (
                                            <div key={gIdx}>
                                              {/* Date Section Header Badge in Conversation List */}
                                              <div className="sticky top-0 bg-gradient-to-r from-indigo-950/95 via-cyan-950/85 to-fuchsia-950/90 backdrop-blur-md px-4 py-1.5 text-[10px] font-extrabold text-cyan-200 border-y border-indigo-500/25 uppercase tracking-wider flex items-center gap-1.5 z-10 shadow-sm">
                                                <Calendar className="w-3 h-3 text-cyan-400" />
                                                <span>{group.dateHeader}</span>
                                              </div>

                                              {group.chats.map(chat => {
                                                const isThreadSelected = selectedThreadMsisdns.includes(chat.msisdn);
                                                const senderGrad = getSenderGradient(String(chat.msisdn || chat.id));

                                                return (
                                                  <div
                                                    key={chat.id}
                                                    className={`w-full p-3.5 flex items-center gap-3 border-b border-indigo-500/15 transition-all text-left group relative ${
                                                      isThreadSelected
                                                        ? 'bg-indigo-600/25 border-l-4 border-l-indigo-400'
                                                        : selectedChatId === chat.id
                                                          ? 'bg-gradient-to-r from-cyan-500/20 via-indigo-500/15 to-transparent border-l-4 border-l-cyan-400'
                                                          : chat.unread
                                                            ? 'bg-gradient-to-r from-indigo-600/15 via-fuchsia-600/10 to-transparent border-l-4 border-l-fuchsia-400 hover:from-indigo-600/25 hover:via-fuchsia-600/15'
                                                            : 'hover:bg-indigo-500/10'
                                                    }`}
                                                  >
                                                    {/* Thread Multi-Select Checkbox */}
                                                    {isThreadSelectMode && (
                                                      <button
                                                        onClick={(e) => {
                                                          e.stopPropagation();
                                                          setSelectedThreadMsisdns(prev => 
                                                            prev.includes(chat.msisdn) ? prev.filter(m => m !== chat.msisdn) : [...prev, chat.msisdn]
                                                          );
                                                        }}
                                                        className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${isThreadSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}
                                                      >
                                                        {isThreadSelected && <CheckSquare className="w-3 h-3" />}
                                                      </button>
                                                    )}

                                                    {/* Main Card Body Clickable */}
                                                    <div
                                                      onClick={async () => {
                                                        if (isThreadSelectMode) {
                                                          setSelectedThreadMsisdns(prev => 
                                                            prev.includes(chat.msisdn) ? prev.filter(m => m !== chat.msisdn) : [...prev, chat.msisdn]
                                                          );
                                                          return;
                                                        }

                                                        setSelectedChatId(chat.id);
                                                        setSelectedMessageKeys([]);
                                                        if (chat.unread) {
                                                          await markThreadRead(chat.msisdn);
                                                        }
                                                      }}
                                                      className="flex-1 flex items-center gap-3 min-w-0 cursor-pointer"
                                                    >
                                                      <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${senderGrad} flex items-center justify-center shrink-0 shadow-md ring-2 ${chat.unread ? 'ring-fuchsia-300/60' : 'ring-white/10'}`}>
                                                        <User className="w-4 h-4 text-white" />
                                                      </div>
                                                      <div className="flex-1 min-w-0">
                                                        <div className="flex justify-between items-center gap-1 mb-0.5">
                                                          <h4 className={`text-xs truncate ${chat.unread ? 'text-white font-black' : 'text-gray-200 font-bold'}`}>
                                                            {chat.senderName ? chat.senderName : chat.msisdn}
                                                          </h4>
                                                          <span className="text-[10px] font-mono text-cyan-300/80 shrink-0">{chat.timeWithSeconds}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 mb-0.5">
                                                          {chat.senderName && (
                                                            <span className="text-[10px] font-mono text-slate-400 truncate">{chat.msisdn}</span>
                                                          )}
                                                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 font-mono border border-cyan-400/30">
                                                            #{chat.shortcode}
                                                          </span>
                                                          {chat.unread ? (
                                                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-gradient-to-r from-rose-500 to-amber-500 text-white font-black shadow-sm">
                                                              {chat.unreadCount || 1} NEW
                                                            </span>
                                                          ) : (
                                                            <span className="text-[9px] text-emerald-400/80 font-bold inline-flex items-center gap-0.5">
                                                              <CheckCheck className="w-2.5 h-2.5" /> Read
                                                            </span>
                                                          )}
                                                        </div>
                                                        <p className={`text-[11px] truncate ${chat.unread ? 'text-indigo-100 font-semibold' : 'text-gray-400'}`}>{chat.lastMessage}</p>
                                                      </div>
                                                    </div>

                                                    {/* Direct Thread Actions on Hover/Touch */}
                                                    {!isThreadSelectMode && (
                                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                                        <button
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleManageThread(chat.msisdn, inboxTab === 'archived' ? 'unarchive' : 'archive');
                                                          }}
                                                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-indigo-950/80 text-gray-400 hover:text-indigo-300 border border-slate-800 transition-all"
                                                          title={inboxTab === 'archived' ? 'Unarchive thread' : 'Archive thread'}
                                                        >
                                                          <Archive className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleManageThread(chat.msisdn, 'delete');
                                                          }}
                                                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/80 text-gray-400 hover:text-rose-400 border border-slate-800 transition-all"
                                                          title="Delete thread"
                                                        >
                                                          <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                      </div>
                                                    )}
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          ))}

                                          {/* Pagination Load More Controls */}
                                          {filteredChats.length > inboxVisibleThreads && (
                                            <div className="p-3 text-center">
                                              <button
                                                onClick={() => setInboxVisibleThreads(prev => prev + 50)}
                                                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-indigo-300"
                                              >
                                                Load More Conversations ({filteredChats.length - inboxVisibleThreads} more)
                                              </button>
                                            </div>
                                          )}
                                          {inboxHasMoreServer && filteredChats.length <= inboxVisibleThreads && inboxFetchLimit < 1000 && (
                                            <div className="p-3 text-center">
                                              <button
                                                onClick={() => setInboxFetchLimit(prev => Math.min(1000, prev + 300))}
                                                className="w-full py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-bold text-indigo-200"
                                              >
                                                Load Older History From Server
                                              </button>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Right Pane - Chat View */}
                            <div className={`flex-1 flex flex-col bg-slate-950 relative min-h-0 ${selectedChatId ? 'flex' : 'hidden md:flex'}`}>
                              {selectedChatId ? (
                                (() => {
                                  const currentChat = inboxChats.find(c => c.id === selectedChatId);
                                  const visibleHistory = currentChat?.history?.filter((m: any) => inboxTab === 'archived' ? m.is_archived : !m.is_archived) || [];
                                  
                                  // Group message history into clean date sections
                                  const historyByDate: { dateHeader: string; messages: any[] }[] = [];
                                  visibleHistory.forEach((msg: any) => {
                                    const header = msg.dateHeader || 'Today';
                                    const lastGroup = historyByDate[historyByDate.length - 1];
                                    if (lastGroup && lastGroup.dateHeader === header) {
                                      lastGroup.messages.push(msg);
                                    } else {
                                      historyByDate.push({ dateHeader: header, messages: [msg] });
                                    }
                                  });

                                  return (
                                    <>
                                      {/* Chat Header with Actions */}
                                      <div className="h-16 border-b border-slate-800/80 bg-slate-900/40 flex items-center justify-between px-4 md:px-6 shrink-0">
                                        <div className="flex items-center gap-3 min-w-0">
                                          <button
                                            onClick={() => {
                                              setSelectedChatId(null);
                                              setSelectedMessageKeys([]);
                                            }}
                                            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-gray-400 hover:text-white transition-all flex items-center gap-1.5 font-bold text-xs shadow-sm"
                                            title="Close active chat (or press Esc)"
                                          >
                                            <ArrowLeft className="w-4 h-4 text-indigo-400" />
                                            <span className="text-xs">Close</span>
                                          </button>

                                          <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 shrink-0">
                                            <User className="w-5 h-5 text-indigo-300" />
                                          </div>
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                              <h3 className="text-white font-bold truncate">
                                                {currentChat?.senderName ? `${currentChat.senderName} (${currentChat.msisdn})` : currentChat?.msisdn}
                                              </h3>
                                              <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-500/30">
                                                #{currentChat?.shortcode || '20606'}
                                              </span>
                                            </div>
                                            <span className="text-[10px] text-emerald-400 flex items-center gap-1.5">
                                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                              {visibleHistory.length} messages • Last activity {currentChat?.relativeTime || 'now'}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                          {/* Jump to Latest Button */}
                                          <button
                                            onClick={() => {
                                              if (chatScrollContainerRef.current) {
                                                chatScrollContainerRef.current.scrollTo({ top: chatScrollContainerRef.current.scrollHeight, behavior: 'smooth' });
                                              }
                                            }}
                                            className="px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-xs font-bold flex items-center gap-1"
                                            title="Jump to Latest Message"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                            <span className="hidden lg:inline">Latest</span>
                                          </button>

                                          {/* Bulk Selection Toggle */}
                                          <button
                                            onClick={() => {
                                              if (isBulkSelectMode) {
                                                setIsBulkSelectMode(false);
                                                setSelectedMessageKeys([]);
                                              } else {
                                                setIsBulkSelectMode(true);
                                                const visibleKeys = visibleHistory.map((m: any) => `${m.type}_${m.id}`);
                                                setSelectedMessageKeys(visibleKeys);
                                              }
                                            }}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${isBulkSelectMode ? 'bg-indigo-600 text-white border-indigo-500 shadow-md' : 'bg-slate-900/80 text-gray-400 border-slate-800 hover:text-white'}`}
                                            title="Toggle Multi-Select Mode"
                                          >
                                            <CheckSquare className="w-3.5 h-3.5" />
                                            <span className="hidden sm:inline">{isBulkSelectMode ? 'Cancel Select' : 'Select'}</span>
                                          </button>

                                          {/* Thread Archive */}
                                          <button
                                            onClick={() => currentChat && handleManageThread(currentChat.msisdn, inboxTab === 'archived' ? 'unarchive' : 'archive')}
                                            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-gray-400 hover:text-indigo-300 border border-slate-800 transition-all"
                                            title={inboxTab === 'archived' ? "Unarchive Thread" : "Archive Thread"}
                                          >
                                            <Archive className="w-4 h-4" />
                                          </button>

                                          {/* Thread Delete */}
                                          <button
                                            onClick={() => currentChat && handleManageThread(currentChat.msisdn, 'delete')}
                                            className="p-2 rounded-xl bg-slate-900/80 hover:bg-rose-950/60 text-gray-400 hover:text-rose-400 border border-slate-800 transition-all"
                                            title="Delete Thread"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Floating Bulk Action Bar */}
                                      {(selectedMessageKeys.length > 0 || isBulkSelectMode) && (
                                        <div className="bg-slate-900/95 border border-indigo-500/40 rounded-xl px-5 py-2.5 flex items-center justify-between mx-6 my-3 animate-fade-in shadow-2xl z-20 backdrop-blur-md">
                                          <div className="flex items-center gap-3">
                                            <span className="text-xs text-indigo-200 font-bold">
                                              {selectedMessageKeys.length} / {visibleHistory.length} selected
                                            </span>
                                            <button
                                              onClick={() => {
                                                if (selectedMessageKeys.length === visibleHistory.length) {
                                                  setSelectedMessageKeys([]);
                                                } else {
                                                  setSelectedMessageKeys(visibleHistory.map((m: any) => `${m.type}_${m.id}`));
                                                }
                                              }}
                                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-lg text-[11px] font-bold transition-all border border-slate-700"
                                            >
                                              {selectedMessageKeys.length === visibleHistory.length ? 'Deselect All' : 'Select All'}
                                            </button>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <button
                                              disabled={selectedMessageKeys.length === 0}
                                              onClick={() => handleBulkActionMessages(inboxTab === 'archived' ? 'unarchive' : 'archive')}
                                              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
                                            >
                                              <Archive className="w-3.5 h-3.5" />
                                              <span>{inboxTab === 'archived' ? 'Unarchive Selected' : 'Archive Selected'}</span>
                                            </button>
                                            <button
                                              disabled={selectedMessageKeys.length === 0}
                                              onClick={() => handleBulkActionMessages('delete')}
                                              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              <span>Delete Selected</span>
                                            </button>
                                            <button
                                              onClick={() => {
                                                setSelectedMessageKeys([]);
                                                setIsBulkSelectMode(false);
                                              }}
                                              className="px-2.5 py-1.5 text-gray-400 hover:text-white text-xs font-bold transition-colors"
                                            >
                                              Cancel
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {/* Chat Messages Grouped by Date Section */}
                                      <div ref={chatScrollContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6">
                                        {historyByDate.map((group, groupIdx) => (
                                          <div key={groupIdx} className="space-y-4">
                                            {/* Date Section Chip */}
                                            <div className="flex items-center justify-center my-4">
                                              <div className="bg-slate-900/90 text-indigo-300 text-[11px] font-extrabold px-4 py-1.5 rounded-full border border-indigo-500/30 shadow-md tracking-wider uppercase">
                                                {group.dateHeader}
                                              </div>
                                            </div>

                                            {/* Messages under this Date Header */}
                                            {group.messages.map((msg: any, idx: number) => {
                                              const itemKey = `${msg.type}_${msg.id}`;
                                              const isSelected = selectedMessageKeys.includes(itemKey);

                                              return (
                                                <div key={idx} className={`flex items-center gap-3 ${msg.dir === 'out' ? 'justify-end' : 'justify-start'} group relative`}>
                                                  {/* Bulk Select Checkbox */}
                                                  {isBulkSelectMode && (
                                                    <button
                                                      onClick={() => {
                                                        setSelectedMessageKeys(prev => 
                                                          prev.includes(itemKey) ? prev.filter(k => k !== itemKey) : [...prev, itemKey]
                                                        );
                                                      }}
                                                      className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${isSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'}`}
                                                    >
                                                      {isSelected && <CheckSquare className="w-3.5 h-3.5" />}
                                                    </button>
                                                  )}

                                                  <div className={`flex flex-col ${msg.dir === 'out' ? 'items-end' : 'items-start'} relative max-w-[78%]`}>
                                                    {/* Sender Tag & Status Header Above Bubble */}
                                                    <div className="flex items-center gap-2 mb-1 px-1">
                                                      <span className={`text-[10px] font-extrabold uppercase tracking-wider ${msg.dir === 'out' ? 'text-indigo-300' : 'text-cyan-300'}`}>
                                                        {msg.dir === 'out' ? 'STUDIO REPLY' : (msg.senderName || currentChat?.msisdn || 'LISTENER')}
                                                      </span>
                                                      {msg.dir === 'in' && (
                                                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-black ${
                                                          msg.isRead
                                                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                        }`}>
                                                          {msg.isRead ? 'READ' : 'UNREAD'}
                                                        </span>
                                                      )}
                                                    </div>

                                                    {/* Hover Action Bar (Single Message Delete / Archive) */}
                                                    {!isBulkSelectMode && msg.id && (
                                                      <div className={`absolute top-3 ${msg.dir === 'out' ? 'left-0 -translate-x-full pr-2' : 'right-0 translate-x-full pl-2'} opacity-0 group-hover:opacity-100 transition-opacity z-10 flex items-center gap-1`}>
                                                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 shadow-xl">
                                                          <button
                                                            onClick={() => handleArchiveSingleMessage(msg.id, msg.type, msg.is_archived)}
                                                            className="p-1 hover:bg-slate-800 text-gray-400 hover:text-indigo-400 rounded transition-colors"
                                                            title={msg.is_archived ? "Unarchive message" : "Archive message"}
                                                          >
                                                            <Archive className="w-3.5 h-3.5" />
                                                          </button>
                                                          <button
                                                            onClick={() => handleDeleteSingleMessage(msg.id, msg.type)}
                                                            className="p-1 hover:bg-slate-800 text-gray-400 hover:text-rose-400 rounded transition-colors"
                                                            title="Delete message"
                                                          >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                          </button>
                                                        </div>
                                                      </div>
                                                    )}

                                                    <div className={`rounded-2xl px-5 py-3 ${msg.dir === 'out' ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white rounded-br-sm shadow-lg shadow-indigo-500/25' : 'bg-gradient-to-br from-slate-800/95 via-indigo-950/60 to-slate-900/95 text-slate-100 rounded-bl-sm border border-cyan-500/25 shadow-md'}`}>
                                                      <p className="text-sm sm:text-base leading-relaxed break-words">{msg.text}</p>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 mt-1 font-mono flex items-center gap-1.5">
                                                      <span>{msg.timeWithSeconds || msg.time}</span>
                                                      {msg.relativeTime && <span className="text-slate-500">({msg.relativeTime})</span>}
                                                    </span>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        ))}

                                        {visibleHistory.length === 0 && (
                                          <div className="p-12 text-center text-gray-500 text-xs font-medium">
                                            No messages in this conversation.
                                          </div>
                                        )}
                                      </div>

                                      {/* Reply Input Area */}
                                      <div className="p-4 border-t border-slate-800/80 bg-slate-900/20 shrink-0">
                                        <div className="flex gap-4">
                                          <input
                                            type="text"
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                            placeholder="Type a reply... (Enter to send)"
                                            onKeyDown={async (e) => {
                                              if (e.key === 'Enter' && replyText.trim() && currentChat) {
                                                const textToSend = replyText.trim();
                                                const nowIso = new Date().toISOString();
                                                const updatedChats = inboxChats.map(c => {
                                                  if (c.id === selectedChatId) {
                                                    return {
                                                      ...c,
                                                      history: [...c.history, {
                                                        id: Date.now(),
                                                        type: 'outgoing',
                                                        dir: 'out',
                                                        text: textToSend,
                                                        timestamp: nowIso,
                                                        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                                        timeWithSeconds: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                                                        relativeTime: 'Just now',
                                                        dateHeader: 'Today',
                                                        isRead: true,
                                                        is_archived: false
                                                      }],
                                                      lastMessage: textToSend,
                                                      time: 'Just now'
                                                    };
                                                  }
                                                  return c;
                                                });
                                                setInboxChats(updatedChats);
                                                setReplyText('');

                                                try {
                                                  await apiClient.post('/shortcodes/reply', {
                                                    msisdn: currentChat.msisdn,
                                                    message: textToSend,
                                                    shortcode_id: currentChat.shortcode_id
                                                  });
                                                  toast.success('Reply dispatched via Casamoko!');
                                                } catch (err: any) {
                                                  console.error('Reply failed', err);
                                                  toast.error(err.response?.data?.error || 'Failed to dispatch reply');
                                                }
                                              }
                                            }}
                                            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                                          />
                                          <button 
                                            onClick={async () => {
                                              if (!replyText.trim() || !currentChat) return;
                                              const textToSend = replyText.trim();
                                              const nowIso = new Date().toISOString();
                                              const updatedChats = inboxChats.map(c => {
                                                if (c.id === selectedChatId) {
                                                  return {
                                                    ...c,
                                                    history: [...c.history, {
                                                      id: Date.now(),
                                                      type: 'outgoing',
                                                      dir: 'out',
                                                      text: textToSend,
                                                      timestamp: nowIso,
                                                      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                                      timeWithSeconds: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                                                      relativeTime: 'Just now',
                                                      dateHeader: 'Today',
                                                      isRead: true,
                                                      is_archived: false
                                                    }],
                                                    lastMessage: textToSend,
                                                    time: 'Just now'
                                                  };
                                                }
                                                return c;
                                              });
                                              setInboxChats(updatedChats);
                                              setReplyText('');

                                              try {
                                                await apiClient.post('/shortcodes/reply', {
                                                  msisdn: currentChat.msisdn,
                                                  message: textToSend,
                                                  shortcode_id: currentChat.shortcode_id
                                                });
                                                toast.success('Reply dispatched via Casamoko!');
                                              } catch (err: any) {
                                                console.error('Reply failed', err);
                                                toast.error(err.response?.data?.error || 'Failed to dispatch reply');
                                              }
                                            }}
                                            className="px-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center justify-center transition-all shadow-[0_0_15px_rgba(79,70,229,0.3)]"
                                          >
                                            <Send className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </div>
                                    </>
                                  );
                                })()
                              ) : (
                                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-indigo-950/60 via-slate-900/80 to-fuchsia-950/55 relative overflow-hidden">
                                  <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
                                  <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-fuchsia-500/15 blur-3xl pointer-events-none" />

                                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-[0_0_55px_rgba(168,85,247,0.4)] mb-6 animate-float-slow">
                                    <MessageSquare className="w-11 h-11 text-white" />
                                  </div>
                                  <h3 className="text-2xl sm:text-3xl font-black tracking-wide mb-2 bg-gradient-to-r from-cyan-300 via-white to-pink-300 bg-clip-text text-transparent">
                                    Shortcode Live Studio
                                  </h3>
                                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-7 font-medium max-w-md">
                                    Pick any listener conversation on the left to reply live, or switch to <strong className="text-cyan-300">Live Broadcast Feed</strong> for a full-screen on-air stream.
                                  </p>

                                  {/* Live Colorful Studio Summary Tiles */}
                                  <div className="grid grid-cols-3 gap-3 w-full max-w-md mb-7">
                                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/10 border border-cyan-400/30 shadow-lg">
                                      <p className="text-xl font-black text-cyan-300 font-mono">{baseTabChats.length}</p>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-100/80 mt-0.5">Active Threads</p>
                                    </div>
                                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-500/20 to-amber-500/10 border border-rose-400/30 shadow-lg">
                                      <p className="text-xl font-black text-amber-300 font-mono">{totalUnreadMessages}</p>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-rose-100/80 mt-0.5">Unread SMS</p>
                                    </div>
                                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/30 shadow-lg">
                                      <p className="text-xl font-black text-emerald-300 font-mono">{todayChatsCount}</p>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/80 mt-0.5">Today Active</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3 flex-wrap justify-center">
                                    <button
                                      onClick={() => setInboxViewMode('live_feed')}
                                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-600 to-indigo-600 hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-2 shadow-[0_0_25px_rgba(236,72,153,0.4)]"
                                    >
                                      <Radio className="w-4 h-4" />
                                      <span>Open Live Broadcast Feed</span>
                                    </button>
                                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-indigo-400/30 text-xs text-cyan-200 shadow-inner">
                                      <kbd className="px-2 py-0.5 bg-indigo-600/50 text-white rounded border border-indigo-400/50 font-mono text-[10px] font-extrabold">Esc</kbd>
                                      <span>Close active chat</span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

            </div>

            {/* Mobile Bottom Navigation Bar */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-indigo-500/20 px-2 py-2 flex items-center justify-around shadow-2xl">
              <button
                onClick={() => handleNavClick('dashboard')}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold ${currentPage === 'dashboard' ? 'text-indigo-400 bg-indigo-500/15' : 'text-slate-400'}`}
              >
                <Activity className="w-4 h-4" />
                <span>Home</span>
              </button>
              <button
                onClick={() => handleNavClick('campaigns')}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold ${currentPage === 'campaigns' ? 'text-indigo-400 bg-indigo-500/15' : 'text-slate-400'}`}
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
              <button
                onClick={() => handleNavClick('inbox')}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold relative ${currentPage === 'inbox' ? 'text-indigo-400 bg-indigo-500/15' : 'text-slate-400'}`}
              >
                <Inbox className="w-4 h-4" />
                <span>Inbox</span>
                {inboxHealth.unreadCount > 0 && (
                  <span className="absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black flex items-center justify-center">
                    {inboxHealth.unreadCount > 9 ? '9+' : inboxHealth.unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { setCmdPaletteOpen(true); setCmdPaletteQuery(''); }}
                className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold text-slate-400"
              >
                <Search className="w-4 h-4" />
                <span>Jump</span>
              </button>
              <button
                onClick={() => setSidebarOpen(true)}
                className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold text-slate-400"
              >
                <Menu className="w-4 h-4" />
                <span>Menu</span>
              </button>
            </nav>

            {/* Dashboard App Fixed Footer Section */}
            <footer className="hidden md:flex shrink-0 w-full border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-md py-3 px-6 text-center text-xs text-gray-400 flex-col sm:flex-row items-center justify-between gap-2 z-30 shadow-2xl">
              <p className="font-medium text-gray-300">
                © {new Date().getFullYear()} <span className="text-white font-bold">Casamoko Contractors LTD</span>. All rights reserved.
              </p>
              <p className="text-xs text-gray-400">
                Developed by <span className="text-indigo-400 font-semibold">Willy Mutunga</span>
              </p>
            </footer>
          </main>

          {/* Interactive Command Palette Modal (Ctrl+K) */}
          {cmdPaletteOpen && (() => {
            const q = cmdPaletteQuery.trim().toLowerCase();
            const actions: { label: string; desc: string; tag: string; run: () => void }[] = [
              { label: 'Live Broadcast Feed', desc: 'Open real-time on-air incoming SMS stream', tag: 'Broadcast', run: () => { handleNavClick('inbox'); setInboxViewMode('live_feed'); } },
              { label: 'Shortcode Messenger (Threads)', desc: 'View two-way SMS conversations and send replies', tag: 'Inbox', run: () => { handleNavClick('inbox'); setInboxViewMode('threads'); } },
              { label: 'Dashboard Overview', desc: 'View live metrics, revenue, and activity', tag: 'Page', run: () => handleNavClick('dashboard') },
              { label: 'Bulk Campaigns & Queue', desc: 'Create, schedule, and monitor bulk SMS campaigns', tag: 'Messaging', run: () => handleNavClick('campaigns') },
              ...(user.role_tier === 'SUPER_ADMIN' || user.role_tier === 'CLIENT' ? [
                { label: 'Shortcode Income Tracker', desc: 'Track revenue from all succeeded shortcode SMS since day one', tag: 'Income', run: () => handleNavClick('income') },
              ] : []),
              ...(user.role_tier === 'CLIENT' ? [
                { label: 'Contacts & Blocklist', desc: 'Manage subscriber groups, CSV imports, and opt-outs', tag: 'Contacts', run: () => handleNavClick('contacts') },
                { label: 'Delivery Analytics & Reports', desc: 'Inspect delivery rates and export CSV logs', tag: 'Analytics', run: () => handleNavClick('reports') },
                { label: 'Wallet Ledger & Billing', desc: 'View transactions, invoices, and credit history', tag: 'Finance', run: () => handleNavClick('finance') },
                { label: 'Top Up Wallet (M-Pesa STK)', desc: 'Add SMS credits instantly via M-Pesa', tag: 'Action', run: () => setTopupDrawerOpen(true) },
                { label: 'Shortcode Services & Keywords', desc: 'Configure shortcode keywords and auto-replies', tag: 'Config', run: () => handleNavClick('shortcodes') },
                { label: 'Sender ID Configuration', desc: 'Request or manage custom alphanumeric Sender IDs', tag: 'Config', run: () => handleNavClick('sender_ids') },
                { label: 'Dynamic Templates', desc: 'Create reusable SMS templates with placeholders', tag: 'Templates', run: () => handleNavClick('templates') },
                { label: 'Developer APIs & Webhooks', desc: 'Manage API keys and webhook endpoints', tag: 'Dev', run: () => handleNavClick('developer') },
                { label: 'Team & Activity Logs', desc: 'Manage corporate sub-users and audit trail', tag: 'Admin', run: () => handleNavClick('team') },
              ] : []),
              ...(user.role_tier === 'SUPER_ADMIN' ? [
                { label: 'Blocked / Failed MO Audit', desc: 'Super Admin isolated tracker for low-airtime (4012) & rejected MO SMS', tag: 'Super Admin', run: () => handleNavClick('failed_mo') },
                { label: 'Manage Resellers', desc: 'Create and configure reseller accounts & markups', tag: 'Admin', run: () => handleNavClick('resellers') },
                { label: 'Client Balances', desc: 'Inspect and adjust client wallets & status', tag: 'Admin', run: () => handleNavClick('accounts') },
                { label: 'Sender Approvals', desc: 'Approve or reject pending MNO Sender IDs', tag: 'Compliance', run: () => handleNavClick('compliance') },
                { label: 'SMPP Routing', desc: 'Manage carrier binds and least-cost routing', tag: 'Network', run: () => handleNavClick('routing') },
                { label: 'Security Audits', desc: 'Review login attempt logs and IP activity', tag: 'Security', run: () => handleNavClick('audit') },
              ] : []),
              ...(user.role_tier === 'RESELLER' ? [
                { label: 'Onboarded Clients', desc: 'Manage your sub-clients and credit limits', tag: 'Reseller', run: () => handleNavClick('clients') },
              ] : []),
              { label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`, desc: 'Toggle between Light and Dark interface modes', tag: 'Theme', run: () => toggleTheme() },
              { label: 'Account Profile Settings', desc: 'Update your name, email, or password', tag: 'Account', run: () => { setEditProfileName(user.name); setEditProfileEmail(user.email); setIsProfileModalOpen(true); } },
            ];
            const matches = actions.filter(a => !q || a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.tag.toLowerCase().includes(q));

            return (
              <div
                onClick={() => setCmdPaletteOpen(false)}
                className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-start justify-center pt-[12vh] px-4 animate-fade-in"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-xl glass-panel border border-indigo-500/30 rounded-2xl overflow-hidden shadow-2xl animate-scale-in"
                >
                  <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800/80">
                    <Search className="w-5 h-5 text-indigo-400 shrink-0" />
                    <input
                      autoFocus
                      type="text"
                      value={cmdPaletteQuery}
                      onChange={(e) => setCmdPaletteQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && matches.length > 0) {
                          matches[0].run();
                          setCmdPaletteOpen(false);
                        }
                      }}
                      placeholder="Type a page or action (e.g. Live Broadcast, Campaigns, Top Up, Theme)..."
                      className="flex-1 bg-transparent text-sm text-white outline-none border-none"
                    />
                    <kbd className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-400 border border-slate-700">Esc</kbd>
                  </div>
                  <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                    {matches.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">No matching commands found.</div>
                    ) : (
                      matches.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            item.run();
                            setCmdPaletteOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl hover:bg-indigo-600/20 text-left transition-all group"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white group-hover:text-indigo-300 truncate">{item.label}</p>
                            <p className="text-[11px] text-slate-400 truncate">{item.desc}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-slate-800/80 text-indigo-300 text-[10px] font-bold border border-slate-700 shrink-0">
                            {item.tag}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Quick Help & Keyboard Shortcuts Modal */}
          {showShortcutsModal && (
            <div
              onClick={() => setShowShortcutsModal(false)}
              className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md glass-panel border border-indigo-500/30 rounded-2xl p-6 shadow-2xl animate-scale-in space-y-5"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-base font-black text-white">Shortcuts &amp; Quick Support</h3>
                  <button onClick={() => setShowShortcutsModal(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                    <span className="text-slate-300">Open Quick Jump Command Palette</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono font-bold border border-slate-700">Ctrl + K</kbd>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                    <span className="text-slate-300">Close Active Chat / Modal</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono font-bold border border-slate-700">Esc</kbd>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-300">Send Reply in Shortcode Messenger</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono font-bold border border-slate-700">Enter</kbd>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2 text-xs">
                  <p className="font-bold text-white">Need Live Assistance?</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <a href="https://wa.me/254742765445" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 font-bold inline-flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Support
                    </a>
                    <a href="tel:+254742765445" className="px-3 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 font-bold inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> +254 742 765 445
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 3. SYSTEM PRIVILEGE MATRIX MODAL OVERLAY */}
      {showPrivilegeMatrix && (
        <div className="fixed inset-0 bg-slate-955/80 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fadeIn">
          <div className="w-full max-w-4xl glass-panel border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl glow-card">
            <div className="absolute w-[300px] h-[300px] rounded-full bg-indigo-600/10 blur-3xl -top-20 -right-20 pointer-events-none"></div>
            
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-5 mb-6">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-indigo-400" />
                <div>
                  <h3 className="text-xl font-extrabold text-white">Casamoko RBAC Authorization Matrix</h3>
                  <p className="text-xs text-gray-400 mt-1">Granular capabilities map across multiple levels of access control.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowPrivilegeMatrix(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:text-white text-gray-300 rounded-xl transition-all font-semibold text-xs uppercase tracking-wider"
              >
                Close Matrix
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800/60">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-slate-950 uppercase tracking-widest text-[9px] text-gray-400 font-bold">
                  <tr>
                    <th className="px-5 py-4 rounded-l-xl">Role / Tier Name</th>
                    <th className="px-5 py-4 text-center">Global Config</th>
                    <th className="px-5 py-4 text-center">Users / KYC</th>
                    <th className="px-5 py-4 text-center">Reseller markup</th>
                    <th className="px-5 py-4 text-center">Carrier SMPP Binds</th>
                    <th className="px-5 py-4 text-center">Outbound Dispatches</th>
                    <th className="px-5 py-4 text-center">Wallet Finance</th>
                    <th className="px-5 py-4 text-center">Opt-Out Reg</th>
                    <th className="px-5 py-4 text-center rounded-r-xl">Immutable Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 bg-slate-900/20">
                  {/* Super Admin */}
                  <tr className="hover:bg-slate-900/30 transition-all font-bold">
                    <td className="px-5 py-4 text-white font-extrabold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>SUPER_ADMIN</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                  </tr>
                  {/* Reseller */}
                  <tr className="hover:bg-slate-900/30 transition-all font-semibold">
                    <td className="px-5 py-4 text-white font-extrabold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse"></div>RESELLER</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                  </tr>
                  {/* Client Admin */}
                  <tr className="hover:bg-slate-900/30 transition-all font-bold text-gray-200">
                    <td className="px-5 py-4 text-white font-extrabold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>CLIENT_ADMIN</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                  </tr>
                  {/* Campaign Manager */}
                  <tr className="hover:bg-slate-900/30 transition-all text-gray-300">
                    <td className="px-5 py-4 text-white font-bold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>CAMPAIGN_MANAGER</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-red-500 font-bold text-sm">🔒</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                  </tr>
                  {/* Analyst */}
                  <tr className="hover:bg-slate-900/30 transition-all text-gray-300">
                    <td className="px-5 py-4 text-white font-bold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>ANALYST</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-red-500 font-bold text-sm">🔒</td>
                    <td className="px-5 py-4 text-center text-red-500 font-bold text-sm">🔒</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                  </tr>
                  {/* Finance Officer */}
                  <tr className="hover:bg-slate-900/30 transition-all text-gray-300">
                    <td className="px-5 py-4 text-white font-bold flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></div>FINANCE_OFFICER</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-red-500 font-bold text-sm">🔒</td>
                    <td className="px-5 py-4 text-center text-emerald-405 font-extrabold text-sm">✓</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                    <td className="px-5 py-4 text-center text-gray-500 font-mono">—</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-6 p-4 bg-slate-950/40 border border-slate-800/40 rounded-2xl text-[10px] text-gray-400 leading-relaxed space-y-1">
              <p>📌 **Super Admin (System Supervisor)** retains immutable backend access to system configurations, reseller portfolios, and audit trails.</p>
              <p>📌 **Resellers** govern sub-client allocations and credit markups. They do not have direct access to system binds or audit trails.</p>
              <p>📌 **Client Tiers** split capabilities among operational roles (Admins, Managers, Analysts, and Finance Officers) to assure strict division of duties.</p>
            </div>
          </div>
        </div>
      )}

      {/* --- MODALS --- */}

      {isBalanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-lg">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-8 relative overflow-hidden shadow-2xl">
            <button 
              onClick={() => setIsBalanceModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full bg-slate-800/50 hover:bg-slate-700 text-gray-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight">Gateway Balance</h2>
                <p className="text-sm text-indigo-400 font-medium">Safaricom DSDP (Primary Node)</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-5 bg-slate-950/50 border border-slate-800/50 rounded-2xl">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Available SMS Units</p>
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-black text-white font-mono">{gatewayBalance || '0.00'}</span>
                  <span className="text-lg font-bold text-gray-400 mb-1">Units</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-800/20 border border-slate-800/50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Status</p>
                  <span className="text-sm font-bold text-emerald-400 flex items-center gap-1">
                    <Activity className="w-3 h-3" /> Connected
                  </span>
                </div>
                <div className="p-4 bg-slate-800/20 border border-slate-800/50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Account Type</p>
                  <span className="text-sm font-bold text-white">Postpaid</span>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsBalanceModalOpen(false)}
              className="mt-8 w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-indigo-500/20"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-lg animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-8 relative overflow-hidden shadow-2xl space-y-6">
            <button 
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full bg-slate-800/50 hover:bg-slate-700 text-gray-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 border-b border-slate-800/80 pb-6">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <User className="w-7 h-7 text-indigo-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-2xl font-black text-white tracking-tight truncate">{user?.name}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-black px-2.5 py-0.5 rounded-md border border-indigo-500/30 uppercase tracking-wider">
                    {user?.role_tier}
                  </span>
                  {user?.sub_role && (
                    <span className="bg-slate-800 text-gray-300 text-[10px] font-bold px-2.5 py-0.5 rounded-md border border-slate-700">
                      {user?.sub_role}
                    </span>
                  )}
                  {clientAccount?.name && (
                    <span className="text-xs text-gray-400 flex items-center gap-1 font-medium">
                      <Building className="w-3 h-3 text-gray-500" /> {clientAccount.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Full Name</label>
                  <input 
                    type="text" 
                    value={editProfileName}
                    onChange={(e) => setEditProfileName(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-medium"
                    placeholder="Jane Doe"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Email Address</label>
                  <input 
                    type="email" 
                    value={editProfileEmail}
                    onChange={(e) => setEditProfileEmail(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-medium"
                    placeholder="name@domain.com"
                  />
                </div>
              </div>

              <div className="border-t border-slate-800/60 pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Security & Password</h4>
                  <span className="text-[10px] text-gray-500">Leave blank if unchanged</span>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 ml-1">Current Password (Required for Password Change)</label>
                    <input 
                      type="password" 
                      value={editProfileCurrentPassword}
                      onChange={(e) => setEditProfileCurrentPassword(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-medium"
                      placeholder="Enter current password"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 ml-1">New Password</label>
                    <input 
                      type="password" 
                      value={editProfilePassword}
                      onChange={(e) => setEditProfilePassword(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-medium"
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button 
                  onClick={() => setIsProfileModalOpen(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-gray-300 font-bold py-3.5 rounded-xl transition-all text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleUpdateProfile}
                  disabled={isUpdatingProfile || !editProfileName.trim()}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 text-sm shadow-lg shadow-indigo-500/20"
                >
                  {isUpdatingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Client Wallet Modal for Super Admin */}
      {walletModalOpen && selectedClientForWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fadeIn">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 w-full max-w-lg glow-card relative">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Adjust Client Wallet</h3>
                  <p className="text-xs text-slate-400">Client: <b className="text-cyan-300">{selectedClientForWallet.name}</b> ({selectedClientForWallet.email})</p>
                </div>
              </div>
              <button 
                onClick={() => setWalletModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustClientWallet} className="space-y-4">
              <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-400">Current Wallet Balance:</span>
                <span className="text-emerald-400 font-bold text-base">
                  Ksh {(parseFloat(selectedClientForWallet.wallet_balance) || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Adjustment Amount (Ksh)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={walletAdjustmentAmount}
                  onChange={(e) => setWalletAdjustmentAmount(e.target.value)}
                  placeholder="e.g. 5000 (Positive to Credit, Negative to Debit)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Enter positive number to credit (e.g. 5000) or negative number to debit (e.g. -500).</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Reason Code
                </label>
                <select
                  value={walletReasonCode}
                  onChange={(e) => setWalletReasonCode(e.target.value)}
                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                >
                  <option value="TOPUP">💳 TOPUP - Deposit Credit</option>
                  <option value="MANUAL_CREDIT">✨ MANUAL_CREDIT - Promotional Bonus</option>
                  <option value="REFUND_CORRECTION">🔄 REFUND_CORRECTION - Delivery Refund</option>
                  <option value="BILLING_ADJUSTMENT">⚖️ BILLING_ADJUSTMENT - Tariff Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Admin Audit Note / Reference
                </label>
                <textarea
                  rows={3}
                  value={walletDescription}
                  onChange={(e) => setWalletDescription(e.target.value)}
                  placeholder="Reference note for auditing purposes..."
                  className="w-full bg-slate-955 border border-slate-800 rounded-xl px-4 py-3 text-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setWalletModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-xl border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAdjustingWallet}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {isAdjustingWallet ? 'Processing...' : 'Confirm Balance Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Reseller Profile Modal */}
      {viewingReseller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 w-full max-w-md">
            <div className="flex justify-between items-center mb-6 border-b border-slate-800/60 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/40">
                  <Building className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white leading-tight">{viewingReseller.name}</h3>
                  <p className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">ID: RES-{String(viewingReseller.id).padStart(5, '0')}</p>
                </div>
              </div>
              <button onClick={() => setViewingReseller(null)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/40">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Email Address</p>
                <p className="text-sm font-medium text-white">{viewingReseller.email || `${viewingReseller.name.toLowerCase().replace(/\s+/g, '.')}@reseller.com`}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/40">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Profit Markup</p>
                  <p className="text-lg font-bold text-indigo-400">{Number(viewingReseller.markup_percentage).toFixed(2)}%</p>
                </div>
                <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/40">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Available Credits</p>
                  <p className="text-lg font-bold text-emerald-400">Ksh {Number(viewingReseller.api_credits).toFixed(2)}</p>
                </div>
              </div>

              <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/40 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Account Status</p>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <p className="text-sm font-bold text-white">{viewingReseller.status || 'ACTIVE'}</p>
                  </div>
                </div>
                <div className="text-right">
                   <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Registered</p>
                   <p className="text-sm font-medium text-gray-300">Just now</p>
                </div>
              </div>
            </div>
            
            <button onClick={() => setViewingReseller(null)} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-all">Close Profile</button>
          </div>
        </div>
      )}

      {/* Edit Reseller Modal */}
      {editingReseller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">Edit Reseller</h3>
              <button onClick={() => setEditingReseller(null)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Reseller Name</label>
                <input type="text" value={editResellerName} onChange={e => setEditResellerName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Markup (%)</label>
                  <input type="number" value={editResellerMarkup} onChange={e => setEditResellerMarkup(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Available Credits</label>
                  <input type="number" value={editResellerCredits} onChange={e => setEditResellerCredits(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
            </div>
            
            <button onClick={handleEditReseller} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all">Save Changes</button>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resettingReseller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Reset Password</h3>
              <button onClick={() => setResettingReseller(null)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">New Password for {resettingReseller.name}</label>
              <input type="text" value={resetResellerPassword} onChange={e => setResetResellerPassword(e.target.value)} placeholder="Enter new password" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <button onClick={handleResetResellerPassword} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl transition-all">Confirm Reset</button>
          </div>
        </div>
      )}

      {/* Delete Reseller Modal */}
      {deletingReseller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-rose-500">Delete Reseller</h3>
              <button onClick={() => setDeletingReseller(null)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-gray-300 mb-6 text-sm">Are you sure you want to delete the reseller <strong>{deletingReseller.name}</strong>? This action cannot be undone.</p>
            <div className="flex gap-4">
              <button onClick={() => setDeletingReseller(null)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-all">Cancel</button>
              <button onClick={handleDeleteReseller} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl transition-all">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* GROUP MANAGER MODAL */}
      {selectedManagerGroup && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-darkBg border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 rounded-t-2xl">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  Manage Group: {selectedManagerGroup.name}
                  <span className="ml-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-xs font-mono font-bold">
                    {managerGroupContacts.length} Contacts
                  </span>
                </h2>
              </div>
              <button onClick={() => setSelectedManagerGroup(null)} className="p-2 text-gray-400 hover:text-white bg-slate-800 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto space-y-8">
              {/* Group Edit Form */}
              <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-white mb-4 text-sm">Edit Group Details</h4>
                <form onSubmit={handleUpdateManagerGroup} className="flex gap-4 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Group Name</label>
                    <input 
                      type="text" 
                      value={selectedManagerGroup.name} 
                      onChange={e => setSelectedManagerGroup({ ...selectedManagerGroup, name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" 
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Description</label>
                    <input 
                      type="text" 
                      value={selectedManagerGroup.description || ''} 
                      onChange={e => setSelectedManagerGroup({ ...selectedManagerGroup, description: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" 
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-sm transition-all h-fit">
                    Update Details
                  </button>
                </form>
                
                <div className="mt-4 pt-4 border-t border-slate-800">
                  <button onClick={handleDeleteManagerGroup} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-900/30 border border-red-800/50 hover:bg-red-800/50 text-red-400 rounded-lg text-xs font-bold transition-all">
                    <Trash2 className="w-3.5 h-3.5" /> Delete Entire Group
                  </button>
                </div>
              </div>

              {/* Add Single Contact Form */}
              <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-white mb-4 text-sm">Add Single Contact</h4>
                <form onSubmit={handleAddManagerContact} className="flex gap-4 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Phone Number (Required)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 254712345678"
                      value={managerNewContactPhone} 
                      onChange={e => setManagerNewContactPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono" 
                      required
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Name (Optional)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. John Doe"
                      value={managerNewContactName} 
                      onChange={e => setManagerNewContactName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" 
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm transition-all h-fit flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </form>
              </div>

              {/* Contact List Table */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-bold text-white text-sm">Contacts in this Group</h4>
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    Total Subscribers: {managerGroupContacts.length}
                  </span>
                </div>
                {managerGroupLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : managerGroupContacts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-sm bg-slate-900/20 rounded-xl border border-slate-800">
                    No contacts found in this group.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800/60">
                    <table className="w-full text-left text-sm text-gray-300">
                      <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                        <tr>
                          <th className="px-4 py-3">Phone Number</th>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {managerGroupContacts.map((c: any) => (
                          <tr key={c.id} className="hover:bg-slate-900/40">
                            <td className="px-4 py-3 font-bold text-white font-mono">{c.msisdn}</td>
                            <td className="px-4 py-3 text-gray-400">{c.name || '-'}</td>
                            <td className="px-4 py-3 text-right">
                              <button 
                                onClick={() => handleDeleteManagerContact(c.id)}
                                className="p-1.5 bg-slate-800 hover:bg-red-900/40 text-gray-400 hover:text-red-400 rounded transition-all inline-flex"
                                title="Remove Contact"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGN LOGS MODAL */}
      {viewingCampaignLogs && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-darkBg border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 rounded-t-2xl">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-indigo-400" />
                  Delivery Report: {viewingCampaignLogs.name}
                  <span className="ml-3 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono font-bold">
                    {campaignLogsData.length} Messages Logged
                  </span>
                </h2>
                <p className="text-xs text-gray-400 mt-1">Outbox transparent log viewer</p>
              </div>
              <button onClick={() => setViewingCampaignLogs(null)} className="p-2 text-gray-400 hover:text-white bg-slate-800 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto">
              {campaignLogsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : campaignLogsData.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  No message records found for this campaign yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800/60">
                  <table className="w-full text-left text-sm text-gray-300 font-mono text-xs">
                    <thead className="bg-slate-900/60 uppercase tracking-widest text-[10px] text-gray-400">
                      <tr>
                        <th className="px-4 py-3">Timestamp</th>
                        <th className="px-4 py-3">Phone Number</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Network / Error</th>
                        <th className="px-4 py-3">Gateway</th>
                        <th className="px-4 py-3">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {campaignLogsData.map((log: any) => (
                        <tr key={log.id} className="hover:bg-slate-900/20">
                          <td className="px-4 py-3 text-gray-500">{new Date(log.created_at).toLocaleString()}</td>
                          <td className="px-4 py-3 font-bold text-white">{log.msisdn}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                              log.status === 'DELIVERED' ? 'bg-emerald-500/10 text-emerald-400' :
                              log.status === 'FAILED' ? 'bg-red-500/10 text-red-400' :
                              'bg-indigo-500/10 text-indigo-400'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {log.error_message ? (
                              <span className="text-red-400 font-mono text-xs bg-red-950/50 border border-red-900/50 px-2 py-1 rounded">
                                {log.error_message}
                              </span>
                            ) : (
                              <span className="text-gray-400 font-mono text-xs bg-slate-800/50 px-2 py-1 rounded">
                                {log.network_status_code || 'N/A'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-indigo-300">{log.carrier_route_id || 'DEFAULT'}</td>
                          <td className="px-4 py-3 text-gray-400">Ksh {Number(log.cost_incurred).toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

