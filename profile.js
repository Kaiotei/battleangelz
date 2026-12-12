// Profile Page JavaScript
// Use shared API_BASE when game-engine.js is present, fallback locally otherwise
const PROFILE_API_BASE = (typeof window !== 'undefined' && typeof window.API_BASE !== 'undefined')
    ? window.API_BASE
    : (window.location.origin || '');

// Active deck state
let allUserNFTs = [];
let activeDeck = [];
const MAX_DECK_SIZE = 4;

document.addEventListener('DOMContentLoaded', () => {
    try {
        // Load and display user profile data
        loadProfileData();
        
        // Initialize wallet button for profile page
        initializeWalletButton();
        
        // Set up event listeners
        setupEventListeners();
        
        // Load saved active deck
        loadSavedDeck();
    } catch (error) {
        console.error('Profile page initialization error:', error);
    }
});

function loadProfileData() {
    const storedUser = localStorage.getItem('currentUser');
    const storedUsername = localStorage.getItem('username');
    const walletAddress = localStorage.getItem('walletAddress');
    const userId = localStorage.getItem('userId');
    
    if (!storedUser || !storedUsername) {
        // User not logged in, redirect to home
        window.location.href = 'index.html';
        return;
    }
    
    try {
        const user = JSON.parse(storedUser);
        
        // Update username displays
        document.getElementById('profileUsernameDisplay').textContent = storedUsername;
        document.getElementById('profileUsernameMini').textContent = storedUsername;
        
        // Update stats
        const wins = user.wins || 0;
        const losses = user.losses || 0;
        const totalGames = wins + losses;
        const winrate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
        
        document.getElementById('statsWins').textContent = wins;
        document.getElementById('statsLosses').textContent = losses;
        document.getElementById('statsGames').textContent = totalGames;
        document.getElementById('statsWinrate').textContent = `${winrate}%`;
        
        document.getElementById('profileWinsMini').textContent = wins;
        document.getElementById('profileLossesMini').textContent = losses;
        
        // Update wallet display
        if (walletAddress) {
            const shortAddress = `${walletAddress.slice(0, 8)}...${walletAddress.slice(-8)}`;
            document.getElementById('profileWalletDisplay').textContent = shortAddress;
            document.getElementById('profileWalletDisplay').title = walletAddress;
            
            // Load NFTs if connected
            loadUserNFTs(walletAddress);
        }
        
        // Load profile picture from server if userId exists
        if (userId) {
            loadProfilePicFromServer(userId);
        } else {
            // Fall back to localStorage
            const profilePic = localStorage.getItem('profilePic');
            if (profilePic) {
                updateProfilePicDisplay(profilePic);
            }
        }
        
        // Update member since (placeholder - would need backend support)
        document.getElementById('profileMemberSince').textContent = new Date().toLocaleDateString();
        
    } catch (error) {
        console.error('Error loading profile data:', error);
    }
}

async function loadProfilePicFromServer(userId) {
    try {
        console.log('Loading profile from server for userId:', userId);
        const response = await fetch(`${PROFILE_API_BASE}/api/profile/${userId}`);
        const data = await response.json();
        console.log('Profile data from server:', data);
        
        if (data.success && data.profile && data.profile.profilePic) {
            // Profile pic from server is a relative path like /uploads/xxx.webp
            const imageUrl = data.profile.profilePic.startsWith('http') 
                ? data.profile.profilePic 
                : `${PROFILE_API_BASE}${data.profile.profilePic}`;
            console.log('Setting profile pic URL:', imageUrl);
            localStorage.setItem('profilePic', imageUrl);
            updateProfilePicDisplay(imageUrl);
        } else {
            // Check localStorage as fallback (accept any valid URL)
            const localPic = localStorage.getItem('profilePic');
            console.log('No server profile pic, checking localStorage:', localPic);
            if (localPic) {
                updateProfilePicDisplay(localPic);
            }
        }
    } catch (error) {
        console.error('Error loading profile from server:', error);
        // Fall back to localStorage
        const profilePic = localStorage.getItem('profilePic');
        if (profilePic) {
            updateProfilePicDisplay(profilePic);
        }
    }
}

function updateProfilePicDisplay(imageUrl) {
    const largePic = document.getElementById('profilePicLarge');
    const miniPic = document.getElementById('profilePicMini');
    if (largePic) largePic.src = imageUrl;
    if (miniPic) miniPic.src = imageUrl;
}

function initializeWalletButton() {
    // Initialize wallet connect button on profile page
    const walletBtn = document.getElementById('connectWalletBtnProfile');
    const walletText = document.getElementById('walletButtonTextProfile');
    
    if (!walletBtn) return;
    
    const savedWallet = localStorage.getItem('walletAddress');
    
    if (savedWallet) {
        if (walletText) {
            walletText.textContent = savedWallet.slice(0, 4) + '...' + savedWallet.slice(-4);
        }
        walletBtn.classList.add('connected');
    }
    
    walletBtn.addEventListener('click', async () => {
        try {
            if (window.solana && window.solana.isPhantom) {
                const resp = await window.solana.connect();
                const address = resp.publicKey.toString();
                localStorage.setItem('walletAddress', address);
                if (walletText) {
                    walletText.textContent = address.slice(0, 4) + '...' + address.slice(-4);
                }
                walletBtn.classList.add('connected');
                loadUserNFTs(address);
            } else {
                alert('Please install Phantom wallet');
            }
        } catch (error) {
            console.error('Wallet connection error:', error);
        }
    });
}

function setupEventListeners() {
    // Upload picture button
    const uploadPicBtn = document.getElementById('uploadPicBtn');
    const profilePicUpload = document.getElementById('profilePicUpload');
    const removePicBtn = document.getElementById('removePicBtn');
    const changePasswordForm = document.getElementById('changePasswordForm');
    const backToGameBtn = document.getElementById('backToGameBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const saveDeckBtn = document.getElementById('saveDeckBtn');
    const clearDeckBtn = document.getElementById('clearDeckBtn');
    
    if (uploadPicBtn && profilePicUpload) {
        uploadPicBtn.addEventListener('click', () => {
            profilePicUpload.click();
        });
        
        // Handle file upload - now uploads to server
        profilePicUpload.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            const largePic = document.getElementById('profilePicLarge');
            const miniPic = document.getElementById('profilePicMini');
            
            if (file) {
                // Show loading state
                if (largePic) largePic.style.opacity = '0.5';
                if (uploadPicBtn) uploadPicBtn.disabled = true;
                
                try {
                    const userId = localStorage.getItem('userId');
                    if (!userId) {
                        showMessage('Please log in to update profile picture', 'error');
                        if (largePic) largePic.style.opacity = '1';
                        if (uploadPicBtn) uploadPicBtn.disabled = false;
                        return;
                    }
                    
                    // Upload to server
                    const formData = new FormData();
                    formData.append('profilePic', file);
                    formData.append('userId', userId);
                    
                    console.log('Uploading profile picture for user:', userId);
                    console.log('API URL:', `${PROFILE_API_BASE}/api/profile/update`);
                    
                    const response = await fetch(`${PROFILE_API_BASE}/api/profile/update`, {
                        method: 'POST',
                        body: formData
                    });
                    
                    console.log('Response status:', response.status);
                    const data = await response.json();
                    console.log('Upload response:', data);
                    
                    if (data.success && data.profilePic) {
                        // Server returns relative path like /uploads/xxx.webp
                        const imageUrl = data.profilePic.startsWith('http') 
                            ? data.profilePic 
                            : `${PROFILE_API_BASE}${data.profilePic}`;
                        console.log('Setting profile pic URL:', imageUrl);
                        localStorage.setItem('profilePic', imageUrl);
                        updateProfilePicDisplay(imageUrl);
                        showMessage('Profile picture updated!', 'success');
                    } else {
                        console.error('Upload failed:', data);
                        showMessage(data.error || 'Failed to upload picture', 'error');
                    }
                } catch (error) {
                    console.error('Upload error:', error);
                    showMessage('Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.', 'error');
                } finally {
                    if (largePic) largePic.style.opacity = '1';
                    if (uploadPicBtn) uploadPicBtn.disabled = false;
                    // Reset file input so same file can be re-uploaded if needed
                    profilePicUpload.value = '';
                }
            }
        });
    }
    
    // Remove picture button
    if (removePicBtn) {
        removePicBtn.addEventListener('click', () => {
            localStorage.removeItem('profilePic');
            const defaultPic = 'https://via.placeholder.com/150';
            const largePic = document.getElementById('profilePicLarge');
            const miniPic = document.getElementById('profilePicMini');
            if (largePic) largePic.src = defaultPic;
            if (miniPic) miniPic.src = defaultPic;
            showMessage('Profile picture removed', 'success');
        });
    }
    
    // Change password form
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await handlePasswordChange();
        });
    }
    
    // Back to game button
    if (backToGameBtn) {
        backToGameBtn.addEventListener('click', () => {
            window.location.href = 'game-board.html';
        });
    }
    
    // Logout button
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                localStorage.removeItem('currentUser');
                localStorage.removeItem('username');
                localStorage.removeItem('authToken');
                localStorage.removeItem('walletAddress');
                localStorage.removeItem('walletType');
                localStorage.removeItem('activeDeck');
                window.location.href = 'index.html';
            }
        });
    }
    
    // Save deck button
    if (saveDeckBtn) {
        saveDeckBtn.addEventListener('click', saveDeck);
    }
    
    // Clear deck button
    if (clearDeckBtn) {
        clearDeckBtn.addEventListener('click', clearDeck);
    }
}

async function handlePasswordChange() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const messageBox = document.getElementById('passwordMessage');
    
    // Validation
    if (newPassword.length < 6) {
        showPasswordMessage('New password must be at least 6 characters', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showPasswordMessage('Passwords do not match', 'error');
        return;
    }
    
    try {
        const username = localStorage.getItem('username');
        
        // First verify current password
        const loginResponse = await fetch('/api/auth/signin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password: currentPassword })
        });
        
        const loginData = await loginResponse.json();
        
        if (!loginData.success) {
            showPasswordMessage('Current password is incorrect', 'error');
            return;
        }
        
        // TODO: Implement password change endpoint on backend
        // For now, just show success message
        showPasswordMessage('Password change functionality coming soon!', 'success');
        
        // Clear form
        document.getElementById('changePasswordForm').reset();
        
    } catch (error) {
        console.error('Password change error:', error);
        showPasswordMessage('Sign-in needs the Battle Angelz game server. Guest play against the AI works without it.', 'error');
    }
}

function showPasswordMessage(message, type) {
    const messageBox = document.getElementById('passwordMessage');
    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;
    messageBox.style.display = 'block';
    
    setTimeout(() => {
        messageBox.style.display = 'none';
    }, 5000);
}

function showMessage(message, type) {
    alert(message); // Simple alert for now
}

// ========================================
// ACTIVE DECK MANAGEMENT
// ========================================

function loadSavedDeck() {
    try {
        const savedDeck = localStorage.getItem('activeDeck');
        if (savedDeck) {
            const parsedDeck = JSON.parse(savedDeck);
            if (Array.isArray(parsedDeck)) {
                activeDeck = parsedDeck.slice(0, MAX_DECK_SIZE);
                updateDeckDisplay();
            }
        }
    } catch (error) {
        console.error('Error loading saved deck:', error);
        activeDeck = [];
    }
}

function toggleNFTSelection(nft, nftElement) {
    const nftId = nft.mint || nft.id || nft.name;
    const index = activeDeck.findIndex(card => (card.mint || card.id || card.name) === nftId);
    
    if (index > -1) {
        // Remove from deck
        activeDeck.splice(index, 1);
        nftElement.classList.remove('selected');
    } else if (activeDeck.length < MAX_DECK_SIZE) {
        // Add to deck
        activeDeck.push(nft);
        nftElement.classList.add('selected');
    } else {
        showDeckMessage('Deck is full! Remove a card first.', 'error');
        return;
    }
    
    updateDeckDisplay();
}

function updateDeckDisplay() {
    const deckCount = document.getElementById('deckCount');
    const saveDeckBtn = document.getElementById('saveDeckBtn');
    const deckSlots = document.querySelectorAll('.deck-slot');
    
    // Update count
    if (deckCount) {
        deckCount.textContent = activeDeck.length;
    }
    
    // Enable/disable save button
    if (saveDeckBtn) {
        saveDeckBtn.disabled = activeDeck.length !== MAX_DECK_SIZE;
    }
    
    // Update deck slots
    deckSlots.forEach((slot, index) => {
        if (activeDeck[index]) {
            const nft = activeDeck[index];
            slot.classList.remove('empty');
            slot.innerHTML = `
                <img src="${nft.image || 'https://via.placeholder.com/80'}" alt="${nft.name}" class="deck-slot-image">
                <span class="deck-slot-name">${nft.name || 'Battle Angel'}</span>
                <button class="remove-from-deck" data-index="${index}">✕</button>
            `;
            
            // Add remove button listener
            const removeBtn = slot.querySelector('.remove-from-deck');
            if (removeBtn) {
                removeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    removeFromDeck(index);
                });
            }
        } else {
            slot.classList.add('empty');
            slot.innerHTML = `
                <span class="slot-number">${index + 1}</span>
                <span class="slot-label">Empty</span>
            `;
        }
    });
    
    // Update NFT gallery selection states
    updateNFTGallerySelections();
}

function updateNFTGallerySelections() {
    const nftItems = document.querySelectorAll('.nft-item[data-nft-id]');
    nftItems.forEach(item => {
        const nftId = item.dataset.nftId;
        const isInDeck = activeDeck.some(card => (card.mint || card.id || card.name) === nftId);
        if (isInDeck) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
}

function removeFromDeck(index) {
    if (index >= 0 && index < activeDeck.length) {
        activeDeck.splice(index, 1);
        updateDeckDisplay();
    }
}

function saveDeck() {
    if (activeDeck.length !== MAX_DECK_SIZE) {
        showDeckMessage(`Please select exactly ${MAX_DECK_SIZE} cards for your deck.`, 'error');
        return;
    }
    
    try {
        localStorage.setItem('activeDeck', JSON.stringify(activeDeck));
        showDeckMessage('Deck saved successfully! These cards will be used in battle.', 'success');
    } catch (error) {
        console.error('Error saving deck:', error);
        showDeckMessage('Error saving deck. Please try again.', 'error');
    }
}

function clearDeck() {
    activeDeck = [];
    updateDeckDisplay();
    showDeckMessage('Deck cleared.', 'success');
}

function showDeckMessage(message, type) {
    const messageBox = document.getElementById('deckMessage');
    if (!messageBox) return;
    
    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;
    messageBox.style.display = 'block';
    
    setTimeout(() => {
        messageBox.style.display = 'none';
    }, 4000);
}

async function loadUserNFTs(walletAddress) {
    const nftGallery = document.getElementById('nftGallery');
    const deckCard = document.getElementById('deckCard');
    const deckInstructions = document.getElementById('deckInstructions');
    
    nftGallery.innerHTML = '<p class="nft-message">Loading NFTs...</p>';
    
    try {
        const response = await fetch(`${PROFILE_API_BASE}/api/nft/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                walletAddress,
                collectionAddress: 'Ftyp8wyxuQkzamHrUqvCwGefRP9dxynDJAusevhcWS9L'
            })
        });
        
        const data = await response.json();
        
        if (data.success && data.nfts && data.nfts.length > 0) {
            allUserNFTs = data.nfts;
            nftGallery.innerHTML = '';
            
            // Show deck card and instructions if user has more than the maximum deck size
            if (data.nfts.length > MAX_DECK_SIZE) {
                if (deckCard) deckCard.style.display = 'block';
                if (deckInstructions) deckInstructions.style.display = 'block';
            } else {
                // Auto-select all NFTs if deck size limit or fewer
                activeDeck = data.nfts.slice(0, MAX_DECK_SIZE);
                localStorage.setItem('activeDeck', JSON.stringify(activeDeck));
            }
            
            // Display all NFTs
            data.nfts.forEach((nft, index) => {
                const nftId = nft.mint || nft.id || nft.name || `nft-${index}`;
                const isSelected = activeDeck.some(card => (card.mint || card.id || card.name) === nftId);
                
                const nftItem = document.createElement('div');
                nftItem.className = `nft-item ${isSelected ? 'selected' : ''}`;
                nftItem.dataset.nftId = nftId;
                nftItem.innerHTML = `
                    <div class="nft-select-indicator">${isSelected ? '✓' : ''}</div>
                    <img src="${nft.image || 'https://via.placeholder.com/150'}" alt="${nft.name}" class="nft-image">
                    <div class="nft-name">${nft.name || 'Battle Angel #' + (index + 1)}</div>
                `;
                
                // Add click handler for deck selection (only if more than the deck size limit)
                if (data.nfts.length > MAX_DECK_SIZE) {
                    nftItem.addEventListener('click', () => {
                        toggleNFTSelection(nft, nftItem);
                    });
                    nftItem.style.cursor = 'pointer';
                }
                
                nftGallery.appendChild(nftItem);
            });
            
            // Update deck display
            updateDeckDisplay();
            
        } else {
            nftGallery.innerHTML = '<p class="nft-message">No Battle Angelz NFTs found in your wallet</p>';
        }
    } catch (error) {
        console.error('Error loading NFTs:', error);
        nftGallery.innerHTML = '<p class="nft-message">Error loading NFTs</p>';
    }
}
