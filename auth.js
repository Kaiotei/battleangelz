// ========================================
// BATTLEANGELZ — SERIES 1: GENESIS — AUTHENTICATION
// ========================================

const API_BASE = window.location.origin || '';

let currentUser = null;
let authToken = null;
let connectedWallet = null;
let userNFTs = [];
// Collection address — will be set once minted. Server-side env var takes priority.
const BATTLEANGELZ_COLLECTION_ADDRESS = null;
const SOLANA_EXPLORER_BASE = 'https://explorer.solana.com/address';
let walletEventsBound = false;
let solflareEventsBound = false;
let walletScreenInitialized = false;

// Safely initialize socket (may not be needed on auth pages)
let socket = null;
try {
    if (typeof io !== 'undefined') {
        socket = io();
    }
} catch (e) {
    console.warn('Socket.IO not available:', e);
}

function storeValue(key, value) {
    try {
        if (typeof sessionStorage !== 'undefined' && value !== undefined) {
            sessionStorage.setItem(key, value);
        }
    } catch (error) {
        console.warn('Unable to write to sessionStorage for key', key, error);
    }

    try {
        if (typeof localStorage !== 'undefined' && value !== undefined) {
            localStorage.setItem(key, value);
        }
    } catch (error) {
        console.warn('Unable to write to localStorage for key', key, error);
    }
}

function retrieveValue(key) {
    try {
        if (typeof sessionStorage !== 'undefined') {
            const sessionValue = sessionStorage.getItem(key);
            if (sessionValue !== null) {
                return sessionValue;
            }
        }
    } catch (error) {
        console.warn('Unable to read from sessionStorage for key', key, error);
    }

    try {
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(key);
        }
    } catch (error) {
        console.warn('Unable to read from localStorage for key', key, error);
    }

    return null;
}

function clearValue(key) {
    try {
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem(key);
        }
    } catch (error) {
        console.warn('Unable to remove sessionStorage key', key, error);
    }

    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(key);
        }
    } catch (error) {
        console.warn('Unable to remove localStorage key', key, error);
    }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

function showMessage(message, type = 'info') {
    const messageEl = document.getElementById('authMessage');
    messageEl.textContent = message;
    messageEl.className = `auth-message ${type}`;
    messageEl.style.display = 'block';
    
    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 5000);
}

function validateUsername(username) {
    return /^[a-zA-Z0-9]{3,20}$/.test(username);
}

function validatePassword(password) {
    return password.length >= 6;
}

// ========================================
// AUTHENTICATION FUNCTIONS
// ========================================

async function signUp(username, password, passwordConfirm) {
    if (!validateUsername(username)) {
        showMessage('Username must be 3-20 characters, letters and numbers only', 'error');
        return;
    }

    if (!validatePassword(password)) {
        showMessage('Password must be at least 6 characters', 'error');
        return;
    }

    if (password !== passwordConfirm) {
        showMessage('Passwords do not match', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/api/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            authToken = data.token || null;

            if (authToken) {
                storeValue('authToken', authToken);
            } else {
                clearValue('authToken');
            }

            if (data.user && data.user.id) {
                storeValue('userId', data.user.id);
            } else {
                clearValue('userId');
            }

            if (data.user && data.user.username) {
                storeValue('username', data.user.username);
                storeValue('currentUser', JSON.stringify(data.user));
            }

            showMessage('Account created successfully! Connect your wallet to continue.', 'success');
            setTimeout(() => {
                if (!showWalletScreen()) {
                    window.location.href = 'game-board.html';
                }
            }, 600);
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.', 'error');
        console.error('Sign up error:', error);
    }
}

async function signIn(username, password) {
    if (!username || !password) {
        showMessage('Please enter username and password', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/api/auth/signin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            authToken = data.token || null;

            if (authToken) {
                storeValue('authToken', authToken);
            } else {
                clearValue('authToken');
            }

            if (data.user && data.user.id) {
                storeValue('userId', data.user.id);
            } else {
                clearValue('userId');
            }

            if (data.user && data.user.username) {
                storeValue('username', data.user.username);
                storeValue('currentUser', JSON.stringify(data.user));
            }

            showMessage('Signed in successfully! Connect your wallet to continue.', 'success');
            setTimeout(() => {
                if (!showWalletScreen()) {
                    window.location.href = 'game-board.html';
                }
            }, 600);
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.', 'error');
        console.error('Sign in error:', error);
    }
}

function logout() {
    currentUser = null;
    authToken = null;
    userNFTs = [];
    
    clearValue('authToken');
    clearValue('userId');
    clearValue('username');
    clearValue('currentUser');
    clearValue('connectedWallet');

    handleWalletDisconnect();
    
    const walletScreen = document.getElementById('walletScreen');
    if (walletScreen) {
        walletScreen.style.display = 'none';
    }

    const signInForm = document.getElementById('signInForm');
    if (signInForm) {
        signInForm.style.display = 'block';
    }

    showMessage('Logged out successfully', 'info');
}

// ========================================
// WALLET FUNCTIONS
// ========================================

function formatWalletAddress(address) {
    if (!address || typeof address !== 'string') {
        return '';
    }

    if (address.length <= 12) {
        return address;
    }

    return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function updateWalletStatus(message, statusClass = '') {
    const walletStatusEl = document.getElementById('walletStatus');
    if (!walletStatusEl) {
        return;
    }

    walletStatusEl.className = 'wallet-status';
    if (statusClass) {
        walletStatusEl.classList.add(statusClass);
    }

    walletStatusEl.innerHTML = '';
    const text = document.createElement('p');
    text.textContent = message;
    walletStatusEl.appendChild(text);
}

function setNFTSectionVisible(isVisible) {
    const nftStatusEl = document.getElementById('nftStatus');
    if (!nftStatusEl) {
        return;
    }

    nftStatusEl.style.display = isVisible ? 'block' : 'none';
}

function setNFTLoadingState(message) {
    const nftListEl = document.getElementById('nftList');
    if (!nftListEl) {
        return;
    }

    nftListEl.innerHTML = '';
    const loadingMessage = document.createElement('p');
    loadingMessage.textContent = message;
    nftListEl.appendChild(loadingMessage);
}

function extractTraitValue(metadata, traitName) {
    if (!metadata || !Array.isArray(metadata.attributes)) {
        return null;
    }

    const targetTrait = metadata.attributes.find((attribute) => {
        const type = attribute?.trait_type;
        if (!type) {
            return false;
        }
        return type.toString().toLowerCase() === traitName.toLowerCase();
    });

    return targetTrait ? targetTrait.value : null;
}

function deriveNFTType(nft) {
    if (!nft) {
        return 'Unknown';
    }

    if (nft.metadata?.type) {
        return nft.metadata.type;
    }

    const traitValue = extractTraitValue(nft.metadata, 'type');
    if (traitValue) {
        return traitValue;
    }

    if (nft.type) {
        return nft.type;
    }

    return 'Unknown';
}

function displayNFTErrors(errors) {
    if (!Array.isArray(errors) || errors.length === 0) {
        return;
    }

    const nftListEl = document.getElementById('nftList');
    if (!nftListEl) {
        return;
    }

    const errorContainer = document.createElement('div');
    errorContainer.className = 'nft-error-container';

    errors.forEach((error) => {
        const item = document.createElement('p');
        item.className = 'nft-error-item';
        const mintSnippet = formatWalletAddress(error.mint || '');
        item.textContent = `Skipped mint ${mintSnippet || 'unknown'}: ${error.error || 'Unknown error'}`;
        errorContainer.appendChild(item);
    });

    nftListEl.appendChild(errorContainer);
}

function bindPhantomEvents() {
    if (walletEventsBound) {
        return;
    }

    const provider = window.solana;
    if (!provider || !provider.isPhantom) {
        return;
    }

    provider.on('connect', () => {
        if (provider.publicKey) {
            handleWalletConnected(provider.publicKey.toString());
        }
    });

    provider.on('accountChanged', (newPublicKey) => {
        if (newPublicKey) {
            const address = typeof newPublicKey === 'string' ? newPublicKey : newPublicKey.toString();
            handleWalletConnected(address);
        } else {
            handleWalletDisconnect();
        }
    });

    provider.on('disconnect', () => {
        handleWalletDisconnect();
    });

    walletEventsBound = true;
}

function bindSolflareEvents() {
    if (solflareEventsBound) {
        return;
    }

    const provider = window.solflare;
    if (!provider || !provider.isSolflare) {
        return;
    }

    provider.on('connect', () => {
        if (provider.publicKey) {
            handleWalletConnected(provider.publicKey.toString());
        }
    });

    provider.on('accountChanged', (newPublicKey) => {
        if (newPublicKey) {
            const address = typeof newPublicKey === 'string' ? newPublicKey : newPublicKey.toString();
            handleWalletConnected(address);
        } else {
            handleWalletDisconnect();
        }
    });

    provider.on('disconnect', () => {
        handleWalletDisconnect();
    });

    solflareEventsBound = true;
}

async function handleWalletConnected(walletAddress, options = {}) {
    if (!walletAddress) {
        return;
    }

    const { skipNFTCheck = false } = options;

    connectedWallet = walletAddress;
    storeValue('connectedWallet', walletAddress);

    updateWalletStatus(`Connected: ${formatWalletAddress(walletAddress)}`, 'connected');
    setNFTSectionVisible(true);

    const continueBtn = document.getElementById('continueToGameBtn');
    if (continueBtn) {
        continueBtn.disabled = true;
    }

    if (currentUser?.id) {
        try {
            await saveWalletConnection(walletAddress);
        } catch (error) {
            console.error('Failed to save wallet connection:', error);
        }
    }

    if (!skipNFTCheck) {
        await checkForNFTs(walletAddress);
    }
}

function handleWalletDisconnect() {
    connectedWallet = null;
    userNFTs = [];
    clearValue('connectedWallet');

    updateWalletStatus('Wallet disconnected. Connect a Solana wallet to continue.');
    setNFTSectionVisible(false);

    const continueBtn = document.getElementById('continueToGameBtn');
    if (continueBtn) {
        continueBtn.disabled = true;
    }
}

function prepareWalletScreen() {
    if (walletScreenInitialized) {
        return;
    }

    const connectPhantomBtn = document.getElementById('connectPhantomBtn');
    if (connectPhantomBtn) {
        connectPhantomBtn.addEventListener('click', connectPhantom);
    }

    const connectSolflareBtn = document.getElementById('connectSolflareBtn');
    if (connectSolflareBtn) {
        connectSolflareBtn.addEventListener('click', connectSolflare);
    }

    const connectBackpackBtn = document.getElementById('connectBackpackBtn');
    if (connectBackpackBtn) {
        connectBackpackBtn.addEventListener('click', connectBackpack);
    }

    setNFTSectionVisible(false);

    const skipWalletBtn = document.getElementById('skipWalletBtn');
    if (skipWalletBtn) {
        skipWalletBtn.addEventListener('click', skipWallet);
    }

    const continueBtn = document.getElementById('continueToGameBtn');
    if (continueBtn) {
        continueBtn.addEventListener('click', () => continueToGame(true));
        continueBtn.disabled = true;
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    walletScreenInitialized = true;

    // Detect available wallets and auto-bind events
    const hasPhantom = window.solana && window.solana.isPhantom;
    const hasSolflare = window.solflare && window.solflare.isSolflare;
    const hasBackpack = !!window.backpack;

    if (hasPhantom) {
        bindPhantomEvents();
    }
    if (hasSolflare) {
        bindSolflareEvents();
    }

    // Check for already-connected wallet
    if (hasPhantom && window.solana.isConnected && window.solana.publicKey) {
        handleWalletConnected(window.solana.publicKey.toString(), { skipNFTCheck: false });
    } else if (hasSolflare && window.solflare.isConnected && window.solflare.publicKey) {
        handleWalletConnected(window.solflare.publicKey.toString(), { skipNFTCheck: false });
    } else {
        // Show status based on available wallets
        const detectedWallets = [];
        if (hasPhantom) detectedWallets.push('Phantom');
        if (hasSolflare) detectedWallets.push('Solflare');
        if (hasBackpack) detectedWallets.push('Backpack');

        if (detectedWallets.length > 0) {
            updateWalletStatus(`${detectedWallets.join(', ')} detected. Connect your wallet to load Battleangelz NFTs.`);
        } else {
            updateWalletStatus('No Solana wallet detected. Install Phantom, Solflare, or Backpack to continue.', 'warning');
        }
    }

    const cachedWallet = retrieveValue('connectedWallet');
    if (cachedWallet && !connectedWallet) {
        updateWalletStatus(`Connect your wallet to continue. Last used: ${formatWalletAddress(cachedWallet)}.`);
    }
}

async function connectPhantom() {
    try {
        const provider = window.solana;

        if (!provider || !provider.isPhantom) {
            showMessage('Phantom wallet not detected. Please install Phantom browser extension.', 'error');
            window.open('https://phantom.app/', '_blank');
            return;
        }

        bindPhantomEvents();

        const response = await provider.connect();
        const walletAddress = response.publicKey.toString();
        await handleWalletConnected(walletAddress);

        showMessage('Wallet connected successfully!', 'success');
    } catch (error) {
        if (error?.code === 4001) {
            showMessage('Wallet connection request was rejected.', 'error');
        } else {
            showMessage('Failed to connect wallet: ' + (error.message || error), 'error');
        }
        console.error('Phantom connect error:', error);
    }
}

async function connectSolflare() {
    try {
        if (!window.solflare || !window.solflare.isSolflare) {
            showMessage('Solflare wallet not detected. Please install Solflare browser extension.', 'error');
            window.open('https://solflare.com/', '_blank');
            return;
        }

        bindSolflareEvents();

        await window.solflare.connect();
        const walletAddress = window.solflare.publicKey.toString();

        storeValue('walletType', 'solflare');
        await handleWalletConnected(walletAddress);

        showMessage('Wallet connected successfully!', 'success');
        
    } catch (error) {
        if (error?.code === 4001) {
            showMessage('Wallet connection request was rejected.', 'error');
        } else {
            showMessage('Failed to connect wallet: ' + (error.message || error), 'error');
        }
        console.error('Solflare connect error:', error);
    }
}

async function connectBackpack() {
    try {
        const provider = window.backpack;
        if (!provider) {
            showMessage('Backpack wallet not detected. Please install Backpack browser extension.', 'error');
            window.open('https://backpack.app/', '_blank');
            return;
        }

        await provider.connect();
        const walletAddress = provider.publicKey.toString();

        storeValue('walletType', 'backpack');
        await handleWalletConnected(walletAddress);

        showMessage('Wallet connected successfully!', 'success');
    } catch (error) {
        if (error?.code === 4001) {
            showMessage('Wallet connection request was rejected.', 'error');
        } else {
            showMessage('Failed to connect wallet: ' + (error.message || error), 'error');
        }
        console.error('Backpack connect error:', error);
    }
}

async function saveWalletConnection(walletAddress) {
    try {
        if (!currentUser?.id) {
            return;
        }

        const response = await fetch('/api/wallet/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                walletAddress: walletAddress
            })
        });

        const data = await response.json();
        
        if (!data.success) {
            console.error('Failed to save wallet connection:', data.message);
        }
    } catch (error) {
        console.error('Error saving wallet connection:', error);
    }
}

async function checkForNFTs(walletAddress) {
    setNFTSectionVisible(true);
    setNFTLoadingState('Scanning wallet for Battleangelz NFTs...');
    
    try {
        // Send request to server to check for NFTs
        // collectionAddress can be null — server will use its env var default
        const response = await fetch('/api/nft/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                walletAddress: walletAddress,
                collectionAddress: BATTLEANGELZ_COLLECTION_ADDRESS
            })
        });

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
            userNFTs = Array.isArray(data.nfts) ? data.nfts : [];

            if (userNFTs.length > 0) {
                displayNFTs(userNFTs);
                displayNFTErrors(data.errors);

                const nftNumbers = userNFTs
                    .map((nft) => nft.number)
                    .filter((num) => typeof num === 'number');

                if (nftNumbers.length > 0) {
                    await saveDeck(nftNumbers);
                }

                const continueBtn = document.getElementById('continueToGameBtn');
                if (continueBtn) {
                    continueBtn.disabled = false;
                }
            } else {
                setNFTLoadingState('No Battleangelz NFTs found in this wallet. You can continue with the default deck.');
                displayNFTErrors(data.errors);
            }
        } else {
            setNFTLoadingState(data.error || 'Failed to load NFTs. Using default deck.');
        }
    } catch (error) {
        console.error('Error checking NFTs:', error);
        setNFTLoadingState('Error loading NFTs. Using default deck.');
    }
}

function displayNFTs(nfts) {
    const nftListEl = document.getElementById('nftList');
    nftListEl.innerHTML = '';
    
    if (!nfts || nfts.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.textContent = 'No Battleangelz NFTs detected in this wallet.';
        nftListEl.appendChild(emptyMessage);
        return;
    }

    nfts.forEach((nft) => {
        const nftItem = document.createElement('div');
        nftItem.className = 'nft-item';

        const numberEl = document.createElement('div');
        numberEl.className = 'nft-number';
        numberEl.textContent = typeof nft.number === 'number' ? `#${nft.number}` : 'No #';

        const detailsEl = document.createElement('div');
        detailsEl.className = 'nft-details';

        const nameEl = document.createElement('div');
        nameEl.className = 'nft-name';
        nameEl.textContent = nft.name || nft.metadata?.name || 'Unknown Battleangel';

        const typeEl = document.createElement('div');
        typeEl.className = 'nft-type';
        typeEl.textContent = `Type: ${deriveNFTType(nft)}`;

        const mintEl = document.createElement('div');
        mintEl.className = 'nft-mint';

        if (nft.mint) {
            const explorerLink = document.createElement('a');
            explorerLink.href = `${SOLANA_EXPLORER_BASE}/${nft.mint}`;
            explorerLink.target = '_blank';
            explorerLink.rel = 'noopener noreferrer';
            explorerLink.textContent = formatWalletAddress(nft.mint);
            mintEl.textContent = 'Mint: ';
            mintEl.appendChild(explorerLink);
        }

        detailsEl.appendChild(nameEl);
        detailsEl.appendChild(typeEl);
        if (mintEl.textContent || mintEl.children.length > 0) {
            detailsEl.appendChild(mintEl);
        }

        nftItem.appendChild(numberEl);
        nftItem.appendChild(detailsEl);
        nftListEl.appendChild(nftItem);
    });
}

async function saveDeck(nftNumbers) {
    if (!currentUser?.id) {
        return;
    }

    try {
        const response = await fetch('/api/deck/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                nftNumbers: nftNumbers
            })
        });

        const data = await response.json();
        
        if (!data.success) {
            console.error('Failed to save deck:', data.message);
        }
    } catch (error) {
        console.error('Error saving deck:', error);
    }
}

function skipWallet() {
    // Continue to game with default deck
    continueToGame(false);
}

function continueToGame(useNFTDeck = true) {
    // Store deck preference
    storeValue('useNFTDeck', useNFTDeck ? 'true' : 'false');

    if (useNFTDeck && userNFTs.length > 0) {
        storeValue('userNFTs', JSON.stringify(userNFTs));
    } else {
        clearValue('userNFTs');
    }
    
    // Redirect to game
    window.location.href = 'game-board.html';
}

// ========================================
// UI FUNCTIONS
// ========================================

function showWalletScreen() {
    const walletScreen = document.getElementById('walletScreen');
    if (!walletScreen) {
        return false;
    }

    const signInForm = document.getElementById('signInForm');
    if (signInForm) {
        signInForm.style.display = 'none';
    }

    const signUpForm = document.getElementById('signUpForm');
    if (signUpForm) {
        signUpForm.style.display = 'none';
    }

    walletScreen.style.display = 'block';
    prepareWalletScreen();
    return true;
}

function showSignInForm() {
    const signUpForm = document.getElementById('signUpForm');
    if (signUpForm) {
        signUpForm.style.display = 'none';
    }

    const signInForm = document.getElementById('signInForm');
    if (signInForm) {
        signInForm.style.display = 'block';
    }
}

function showSignUpForm() {
    const signInForm = document.getElementById('signInForm');
    if (signInForm) {
        signInForm.style.display = 'none';
    }

    const signUpForm = document.getElementById('signUpForm');
    if (signUpForm) {
        signUpForm.style.display = 'block';
    }
}

// ========================================
// EVENT LISTENERS
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in
    const savedToken = retrieveValue('authToken');
    const savedUserId = retrieveValue('userId');
    const savedUsername = retrieveValue('username');

    if (savedToken && savedUserId && savedUsername) {
        authToken = savedToken;
        currentUser = {
            id: parseInt(savedUserId),
            username: savedUsername
        };
        // Show wallet screen when available, otherwise go straight to the game
        if (showWalletScreen()) {
            return;
        }

        window.location.href = 'game-board.html';
        return;
    }

    const signInBtn = document.getElementById('signInBtn');
    if (signInBtn) {
        signInBtn.addEventListener('click', () => {
            const username = document.getElementById('signInUsername')?.value.trim() || '';
            const password = document.getElementById('signInPassword')?.value || '';
            signIn(username, password);
        });
    }

    const signInPassword = document.getElementById('signInPassword');
    if (signInPassword) {
        signInPassword.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('signInBtn')?.click();
            }
        });
    }

    const signUpBtn = document.getElementById('signUpBtn');
    if (signUpBtn) {
        signUpBtn.addEventListener('click', () => {
            const username = document.getElementById('signUpUsername')?.value.trim() || '';
            const password = document.getElementById('signUpPassword')?.value || '';
            const passwordConfirm = document.getElementById('signUpPasswordConfirm')?.value || '';
            signUp(username, password, passwordConfirm);
        });
    }

    const signUpPasswordConfirm = document.getElementById('signUpPasswordConfirm');
    if (signUpPasswordConfirm) {
        signUpPasswordConfirm.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('signUpBtn')?.click();
            }
        });
    }

    const showSignUpLink = document.getElementById('showSignUp');
    if (showSignUpLink) {
        showSignUpLink.addEventListener('click', (event) => {
            event.preventDefault();
            showSignUpForm();
        });
    }

    const showSignInLink = document.getElementById('showSignIn');
    if (showSignInLink) {
        showSignInLink.addEventListener('click', (event) => {
            event.preventDefault();
            showSignInForm();
        });
    }
});