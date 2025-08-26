// curesins startpage JavaScript
// Author: Cagatay URESIN
// GitHub: github.com/cagatayuresin

/* ================================
   GLOBAL VARIABLES & INITIALIZATION
   ================================ */

let categories = JSON.parse(localStorage.getItem('startpage-categories')) || [];
let notes = localStorage.getItem('startpage-notes') || '';
let theme = localStorage.getItem('startpage-theme') || 'light';
let language = localStorage.getItem('startpage-language') || detectBrowserLanguage();
let searchEngine = localStorage.getItem('startpage-search-engine') || 'google';
let backgroundImage = localStorage.getItem('startpage-background-image') || '';
let modalCallback = null;
let draggedElement = null;
let draggedData = null;

function detectBrowserLanguage() {
    const browserLang = navigator.language || navigator.userLanguage;
    const langCode = browserLang.split('-')[0];
    
    // Check if we support this language
    if (translations[langCode]) {
        return langCode;
    }
    
    return 'en'; // Default to English
}

function t(key) {
    return translations[language] && translations[language][key] ? translations[language][key] : (translations.en[key] || key);
}

// Bu satırı kaldırıyoruz çünkü dosyanın sonuna taşıdık

function initializeApp() {
    setTheme(theme);
    setLanguage(language);
    setSearchEngine(searchEngine);
    setBackgroundImageIfExists();
    createDefaultCategory();
    loadCategories();
    loadNotes();
    updateClock();
    setInterval(updateClock, 1000);
}

function setupEventListeners() {
    // Profile menu toggle
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.profile-toggle') && !e.target.closest('.profile-menu')) {
            const menu = document.getElementById('profileMenu');
            if (menu) menu.classList.remove('active');
        }
    });

    // Modal events
    const modal = document.getElementById('customModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) closeModal();
        });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeModal();
        if (e.key === 'Enter' && document.getElementById('customModal') && document.getElementById('customModal').classList.contains('active')) {
            e.preventDefault();
            confirmModal();
        }
    });

    // Delete zone events
    setupDeleteZone();
    
    // Search engine buttons
    setupSearchEngineButtons();
}

/* ================================
   LANGUAGE MANAGEMENT
   ================================ */

function changeLanguage(newLang) {
    language = newLang;
    localStorage.setItem('startpage-language', language);
    setLanguage(language);
    loadCategories(); // Reload to update texts
    renderCalendar(currentDate); // Update calendar with new language
}

function setLanguage(lang) {
    // Update language dropdown
    const langSelect = document.getElementById('languageSelect');
    if (langSelect) langSelect.value = lang;
    
    // Update static text elements safely
    const elements = {
        'searchBox': t('searchPlaceholder'),
        'notesArea': t('notesPlaceholder'),
        'exportText': t('exportProfile'),
        'importText': t('importProfile'),
        'resetText': t('resetProfile'),
        'startpageText': t('setStartpage'),
        'languageTitle': t('language'),
        'noCategoriesTitle': t('noCategoriesTitle'),
        'noCategoriesText': t('noCategoriesText')
    };

    Object.keys(elements).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            if (id === 'searchBox' || id === 'notesArea') {
                element.placeholder = elements[id];
            } else {
                element.textContent = elements[id];
            }
        }
    });
}

/* ================================
   THEME MANAGEMENT
   ================================ */

function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    setTheme(theme);
    localStorage.setItem('startpage-theme', theme);
}

function setTheme(newTheme) {
    document.documentElement.setAttribute('data-theme', newTheme);
    const icon = document.getElementById('themeIcon');
    if (icon) {
        icon.className = newTheme === 'light' ? 'ti ti-moon' : 'ti ti-sun';
    }
}

/* ================================
   STARTPAGE FUNCTIONALITY
   ================================ */

function setAsStartpage() {
    const currentUrl = window.location.href;
    const userAgent = navigator.userAgent;
    
    // Chrome-based browsers
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
        showStartpageInstructions('chrome', currentUrl);
    }
    // Firefox
    else if (userAgent.includes('Firefox')) {
        showStartpageInstructions('firefox', currentUrl);
    }
    // Safari
    else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
        showStartpageInstructions('safari', currentUrl);
    }
    // Edge
    else if (userAgent.includes('Edg')) {
        showStartpageInstructions('edge', currentUrl);
    }
    // Other browsers
    else {
        alert(t('startpageNotSupported'));
    }
    
    const menu = document.getElementById('profileMenu');
    if (menu) menu.classList.remove('active');
}

function showStartpageInstructions(browser, url) {
    let instructions = '';
    
    switch(browser) {
        case 'chrome':
            instructions = `
                <h5>Chrome Instructions:</h5>
                <ol style="text-align: left; margin: 15px 0;">
                    <li>Open Chrome Settings (⋮ > Settings)</li>
                    <li>Go to "On startup" section</li>
                    <li>Select "Open a specific page or set of pages"</li>
                    <li>Click "Add a new page"</li>
                    <li>Paste this URL: <code style="word-break: break-all;">${url}</code></li>
                    <li>Click "Add"</li>
                </ol>
            `;
            break;
        case 'firefox':
            instructions = `
                <h5>Firefox Instructions:</h5>
                <ol style="text-align: left; margin: 15px 0;">
                    <li>Open Firefox Settings (≡ > Settings)</li>
                    <li>Go to "Home" section</li>
                    <li>In "Homepage and new windows", select "Custom URLs"</li>
                    <li>Paste this URL: <code style="word-break: break-all;">${url}</code></li>
                </ol>
            `;
            break;
        case 'safari':
            instructions = `
                <h5>Safari Instructions:</h5>
                <ol style="text-align: left; margin: 15px 0;">
                    <li>Open Safari Preferences (Safari > Preferences)</li>
                    <li>Go to "General" tab</li>
                    <li>Set "Safari opens with" to "A new window"</li>
                    <li>Set "New windows open with" to "Homepage"</li>
                    <li>Set "Homepage" to: <code style="word-break: break-all;">${url}</code></li>
                </ol>
            `;
            break;
        case 'edge':
            instructions = `
                <h5>Edge Instructions:</h5>
                <ol style="text-align: left; margin: 15px 0;">
                    <li>Open Edge Settings (⋯ > Settings)</li>
                    <li>Go to "Start, home, and new tabs"</li>
                    <li>Under "When Edge starts", select "Open these pages"</li>
                    <li>Click "Add a new page"</li>
                    <li>Paste this URL: <code style="word-break: break-all;">${url}</code></li>
                </ol>
            `;
            break;
    }
    
    showModal(t('setStartpage'), instructions, function() {
        // Just close modal
    });
}

/* ================================
   PROFILE MANAGEMENT
   ================================ */

function toggleProfileMenu() {
    const menu = document.getElementById('profileMenu');
    if (menu) {
        menu.classList.toggle('active');
    }
}

function exportProfile() {
    const profileData = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        categories: categories,
        notes: notes,
        theme: theme,
        language: language,
        backgroundImage: backgroundImage,
        searchEngine: searchEngine
    };
    
    const dataStr = JSON.stringify(profileData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `startpage-profile-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    const menu = document.getElementById('profileMenu');
    if (menu) menu.classList.remove('active');
}

function importProfile() {
    const fileInput = document.getElementById('fileInput');
    if (fileInput) fileInput.click();
    const menu = document.getElementById('profileMenu');
    if (menu) menu.classList.remove('active');
}

function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const profileData = JSON.parse(e.target.result);
            
            if (profileData.categories && Array.isArray(profileData.categories)) {
                categories = profileData.categories;
                notes = profileData.notes || '';
                theme = profileData.theme || 'light';
                language = profileData.language || 'en';
                searchEngine = profileData.searchEngine || 'google';
                backgroundImage = profileData.backgroundImage || '';
                
                setTheme(theme);
                setLanguage(language);
                setSearchEngine(searchEngine);
                setBackgroundImageIfExists();
                saveData();
                loadCategories();
                loadNotes();
                
                alert(t('profileImported'));
            } else {
                alert(t('invalidProfile'));
            }
        } catch (error) {
            alert(t('errorReading'));
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function resetProfile() {
    if (confirm(t('resetConfirm'))) {
        localStorage.clear();
        categories = [];
        notes = '';
        theme = 'light';
        language = detectBrowserLanguage();
        backgroundImage = '';
        
        setTheme(theme);
        setLanguage(language);
        removeBackgroundImage();
        createDefaultCategory();
        loadCategories();
        const notesArea = document.getElementById('notesArea');
        if (notesArea) notesArea.value = '';
        const menu = document.getElementById('profileMenu');
        if (menu) menu.classList.remove('active');
        alert(t('profileReset'));
    }
}

/* ================================
   SEARCH FUNCTIONALITY
   ================================ */

function setupSearchEngineButtons() {
    const searchEngineButtons = document.querySelectorAll('.search-engine-btn');
    
    searchEngineButtons.forEach(button => {
        button.addEventListener('click', function() {
            const engine = this.getAttribute('data-engine');
            setSearchEngine(engine);
        });
    });
}

function setSearchEngine(engine) {
    searchEngine = engine;
    localStorage.setItem('startpage-search-engine', searchEngine);
    
    // Update active button
    const buttons = document.querySelectorAll('.search-engine-btn');
    buttons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-engine') === engine) {
            btn.classList.add('active');
        }
    });
    
    // Update search box placeholder
    const searchBox = document.getElementById('searchBox');
    if (searchBox) {
        searchBox.placeholder = t('search' + engine.charAt(0).toUpperCase() + engine.slice(1));
    }
}

function handleSearch(event) {
    if (event.key === 'Enter') {
        const query = event.target.value.trim();
        if (query) {
            let searchUrl;
            
            switch (searchEngine) {
                case 'google':
                    searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
                    break;
                case 'bing':
                    searchUrl = `https://www.bing.com/search?q=${encodeURIComponent(query)}`;
                    break;
                case 'duckduckgo':
                    searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
                    break;
                case 'yandex':
                    searchUrl = `https://yandex.com/search/?text=${encodeURIComponent(query)}`;
                    break;
                case 'ecosia':
                    searchUrl = `https://www.ecosia.org/search?q=${encodeURIComponent(query)}`;
                    break;
                default:
                    searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
            }
            
            window.location.href = searchUrl;
        }
    }
}

/* ================================
   MODAL MANAGEMENT
   ================================ */

function showModal(title, bodyHtml, callback) {
    const modal = document.getElementById('customModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    if (modal && modalTitle && modalBody) {
        modalTitle.textContent = title;
        modalBody.innerHTML = bodyHtml;
        modal.classList.add('active');
        modalCallback = callback;
        
        setTimeout(() => {
            const firstInput = document.querySelector('#modalBody input');
            if (firstInput) firstInput.focus();
        }, 100);
    }
}

function closeModal() {
    const modal = document.getElementById('customModal');
    if (modal) {
        modal.classList.remove('active');
    }
    modalCallback = null;
}

function confirmModal() {
    if (modalCallback) {
        modalCallback();
    }
    closeModal();
}

/* ================================
   CATEGORY MANAGEMENT
   ================================ */

function createDefaultCategory() {
    if (categories.length === 0) {
        const defaultCategory = {
            id: 'quick-links',
            name: 'Quick Links',
            urls: [
                { id: '1', url: 'https://www.google.com', name: 'Google' },
                { id: '2', url: 'https://www.youtube.com', name: 'YouTube' },
                { id: '3', url: 'https://github.com', name: 'GitHub' },
                { id: '4', url: 'https://www.gmail.com', name: 'Gmail' }
            ]
        };
        categories.push(defaultCategory);
        saveData();
    }
}

function addCategory() {
    const bodyHtml = `
        <input type="text" class="form-control-custom" id="categoryNameInput" 
               placeholder="${t('enterCategoryName')}" autofocus>
    `;
    
    showModal(t('addCategory'), bodyHtml, function() {
        const nameInput = document.getElementById('categoryNameInput');
        if (nameInput) {
            const name = nameInput.value.trim();
            if (name) {
                const categoryId = Date.now().toString();
                const newCategory = {
                    id: categoryId,
                    name: name,
                    urls: []
                };
                categories.push(newCategory);
                saveData();
                loadCategories();
            }
        }
    });
}

function editCategoryName(categoryId) {
    const category = categories.find(c => c.id === categoryId);
    if (category) {
        const bodyHtml = `
            <input type="text" class="form-control-custom" id="editCategoryInput" 
                   value="${category.name}" autofocus>
        `;
        
        showModal(t('editCategory'), bodyHtml, function() {
            const editInput = document.getElementById('editCategoryInput');
            if (editInput) {
                const newName = editInput.value.trim();
                if (newName) {
                    category.name = newName;
                    saveData();
                    loadCategories();
                }
            }
        });
    }
}

function deleteCategory(categoryId) {
    const category = categories.find(c => c.id === categoryId);
    if (category) {
        const bodyHtml = `
            <p>${t('deleteConfirm')}</p>
            <strong>"${category.name}"</strong> ${t('categoryWillBeDeleted')}
        `;
        
        showModal(t('deleteCategory'), bodyHtml, function() {
            categories = categories.filter(c => c.id !== categoryId);
            saveData();
            loadCategories();
        });
    }
}

/* ================================
   URL MANAGEMENT
   ================================ */

function handleLinkClick(event, url) {
    // Normal tıklamalar için linke gitmesine izin ver
    // Bu fonksiyon event.stopPropagation() olmadan çalışır
    // Böylece link normal davranışını sürdürür
    return true;
}

function startDragging(event) {
    // Sürükleme sadece sürükleme butonundan başlasın
    event.stopPropagation();
    const urlItem = event.target.closest('.url-item');
    if (urlItem) {
        urlItem.setAttribute('dragging', 'true');
    }
}

function addUrl(categoryId) {
    const bodyHtml = `
        <input type="text" class="form-control-custom" id="urlInput" 
               placeholder="${t('enterUrl')}" value="https://" autofocus>
        <input type="text" class="form-control-custom" id="nameInput" 
               placeholder="${t('siteName')}">
    `;
    
    showModal(t('addLink'), bodyHtml, function() {
        const urlInput = document.getElementById('urlInput');
        const nameInput = document.getElementById('nameInput');
        
        if (urlInput) {
            const url = urlInput.value.trim();
            let name = nameInput ? nameInput.value.trim() : '';
            
            if (url && url !== 'https://') {
                if (!name) {
                    name = generateNameFromUrl(url);
                }
                
                const urlId = Date.now().toString();
                const category = categories.find(c => c.id === categoryId);
                if (category) {
                    category.urls.push({ id: urlId, url: url, name: name });
                    saveData();
                    loadCategories();
                }
            }
        }
    });
}

function editUrl(categoryId, urlId) {
    const category = categories.find(c => c.id === categoryId);
    const url = category?.urls.find(u => u.id === urlId);
    
    if (url) {
        const bodyHtml = `
            <input type="text" class="form-control-custom" id="editUrlInput" 
                   value="${url.url}" autofocus>
            <input type="text" class="form-control-custom" id="editNameInput" 
                   value="${url.name}" placeholder="${t('siteName')}">
            <div class="d-flex justify-content-start mt-3">
                <button class="btn-icon btn-danger" onclick="deleteUrlConfirm('${categoryId}', '${urlId}')" title="${t('deleteCategory')}">
                    <i class="ti ti-trash"></i>
                </button>
            </div>
        `;
        
        showModal(t('editLink'), bodyHtml, function() {
            const editUrlInput = document.getElementById('editUrlInput');
            const editNameInput = document.getElementById('editNameInput');
            
            if (editUrlInput) {
                const newUrl = editUrlInput.value.trim();
                let newName = editNameInput ? editNameInput.value.trim() : '';
                
                if (newUrl) {
                    if (!newName) {
                        newName = generateNameFromUrl(newUrl);
                    }
                    
                    url.url = newUrl;
                    url.name = newName;
                    saveData();
                    loadCategories();
                }
            }
        });
    }
}

function deleteUrlConfirm(categoryId, urlId) {
    const category = categories.find(c => c.id === categoryId);
    const url = category?.urls.find(u => u.id === urlId);
    
    if (url && confirm(`${t('deleteLinkConfirm')} "${url.name}"?`)) {
        category.urls = category.urls.filter(u => u.id !== urlId);
        saveData();
        loadCategories();
        closeModal();
    }
}

/* ================================
   DRAG & DROP SYSTEM
   ================================ */

function handleCategoryDragStart(e) {
    e.stopPropagation();
    draggedElement = e.target.closest('.category-box');
    if (!draggedElement) return;
    
    const categoryId = draggedElement.getAttribute('data-category-id');
    
    // Get accurate index from the categories container
    const categoriesContainer = document.getElementById('categoriesContainer');
    const allCategories = Array.from(categoriesContainer.querySelectorAll('.category-box'));
    const draggedIndex = allCategories.indexOf(draggedElement);
    
    console.log(`Starting drag of category at index ${draggedIndex} with ID ${categoryId}`);
    
    draggedData = {
        type: 'category',
        categoryId: categoryId,
        sourceIndex: draggedIndex,
        element: draggedElement
    };
    
    draggedElement.classList.add('dragging');
    
    // Set opacity to make it clear which item is being dragged
    draggedElement.style.opacity = '0.6';
    draggedElement.style.transform = 'rotate(2deg) scale(0.98)';
    
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', '');
}

function handleCategoryDragEnd(e) {
    if (draggedElement) {
        draggedElement.classList.remove('dragging');
        draggedElement.style.opacity = '';
        draggedElement.style.transform = '';
    }
    
    document.querySelectorAll('.category-box').forEach(box => {
        box.classList.remove('drag-over');
    });
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    // Clear the dragged data
    draggedElement = null;
    draggedData = null;
    
    // Re-apply hover effects after a brief delay
    setTimeout(() => {
        const categories = document.querySelectorAll('.category-box');
        categories.forEach(cat => {
            cat.style.transition = 'all 0.3s ease';
        });
    }, 200);
}

function handleDragStart(e) {
    e.stopPropagation();
    
    // Tıklanan hedef link ise, sürükleme işlemi başlatma
    if (e.target.classList.contains('url-link')) {
        e.preventDefault();
        return false;
    }
    
    draggedElement = e.target.closest('.url-item');
    if (!draggedElement) return;
    
    const urlId = draggedElement.getAttribute('data-url-id');
    const categoryId = draggedElement.getAttribute('data-category-id');
    
    const category = categories.find(c => c.id === categoryId);
    const draggedIndex = category ? category.urls.findIndex(url => url.id === urlId) : -1;
    
    draggedData = {
        type: 'url',
        urlId: urlId,
        sourceCategoryId: categoryId,
        sourceIndex: draggedIndex,
        element: draggedElement
    };
    
    draggedElement.classList.add('dragging');
    const deleteZone = document.getElementById('deleteZone');
    if (deleteZone) deleteZone.classList.add('active');
    
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', '');
}

function handleDragEnd(e) {
    if (draggedElement) {
        draggedElement.classList.remove('dragging');
    }
    
    const deleteZone = document.getElementById('deleteZone');
    if (deleteZone) deleteZone.classList.remove('active', 'hover');
    
    document.querySelectorAll('.category-box').forEach(box => {
        box.classList.remove('drag-over');
    });
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    draggedElement = null;
    draggedData = null;
}

function handleDragOver(e) {
    if (!draggedData) return;
    
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    // Remove previous indicators first
    if (draggedData.type === 'category') {
        document.querySelectorAll('.category-box').forEach(box => {
            if (box !== draggedElement) {
                box.classList.remove('drag-over');
            }
        });
    }
    
    const categoryBox = e.target.closest('.category-box');
    if (categoryBox) {
        if (draggedData.type === 'url') {
            categoryBox.classList.add('drag-over');
            const targetUrlItem = e.target.closest('.url-item');
            if (targetUrlItem && targetUrlItem !== draggedElement) {
                const targetCategoryId = categoryBox.getAttribute('data-category-id');
                const sourceCategoryId = draggedData.sourceCategoryId;
                
                if (targetCategoryId === sourceCategoryId) {
                    showDropIndicator(targetUrlItem, e);
                }
            }
        } else if (draggedData.type === 'category') {
            if (categoryBox !== draggedElement) {
                categoryBox.classList.add('drag-over');
                showCategoryDropIndicator(categoryBox, e);
            }
        }
    }
}

function handleDrop(e) {
    e.preventDefault();
    
    if (!draggedData) return;
    
    if (draggedData.type === 'category') {
        handleCategoryDrop(e);
        return;
    }
    
    const categoryBox = e.target.closest('.category-box');
    if (!categoryBox) return;
    
    const targetCategoryId = categoryBox.getAttribute('data-category-id');
    const { urlId, sourceCategoryId, sourceIndex } = draggedData;
    
    const sourceCategory = categories.find(c => c.id === sourceCategoryId);
    const targetCategory = categories.find(c => c.id === targetCategoryId);
    const urlToMove = sourceCategory?.urls.find(u => u.id === urlId);
    
    if (!urlToMove || !sourceCategory || !targetCategory) {
        categoryBox.classList.remove('drag-over');
        return;
    }
    
    const targetUrlItem = e.target.closest('.url-item');
    
    if (targetCategoryId === sourceCategoryId && targetUrlItem && targetUrlItem !== draggedElement) {
        handleSameCategorySorting(sourceCategory, urlToMove, targetUrlItem, sourceIndex);
    } else if (targetCategoryId !== sourceCategoryId) {
        sourceCategory.urls = sourceCategory.urls.filter(u => u.id !== urlId);
        targetCategory.urls.push(urlToMove);
        saveData();
        loadCategories();
    }
    
    categoryBox.classList.remove('drag-over');
}

function handleCategoryDrop(e) {
    e.preventDefault();
    
    if (!draggedData || draggedData.type !== 'category') return;
    
    const targetCategory = e.target.closest('.category-box');
    if (!targetCategory || targetCategory === draggedElement) return;
    
    const categoriesContainer = document.getElementById('categoriesContainer');
    const allCategories = Array.from(categoriesContainer.querySelectorAll('.category-box'));
    
    const targetIndex = allCategories.indexOf(targetCategory);
    const sourceIndex = draggedData.sourceIndex;
    
    console.log(`Moving category from index ${sourceIndex} to index ${targetIndex}`);
    
    if (targetIndex !== -1 && sourceIndex !== -1 && targetIndex !== sourceIndex) {
        // Move the category in the array
        const [movedCategory] = categories.splice(sourceIndex, 1);
        const insertIndex = sourceIndex < targetIndex ? targetIndex : targetIndex;
        categories.splice(insertIndex, 0, movedCategory);
        
        // Save and reload to update the UI
        saveData();
        loadCategories();
    }
}

function handleSameCategorySorting(category, urlToMove, targetUrlItem, sourceIndex) {
    const targetUrlId = targetUrlItem.getAttribute('data-url-id');
    const targetIndex = category.urls.findIndex(u => u.id === targetUrlId);
    
    if (targetIndex !== -1 && targetIndex !== sourceIndex) {
        category.urls.splice(sourceIndex, 1);
        
        let newIndex = targetIndex;
        if (sourceIndex < targetIndex) {
            newIndex = targetIndex - 1;
        }
        
        category.urls.splice(newIndex, 0, urlToMove);
        
        saveData();
        loadCategories();
    }
}

function showDropIndicator(targetElement, event) {
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    const rect = targetElement.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const isAfter = event.clientY > midpoint;
    
    const indicator = document.createElement('div');
    indicator.className = 'drop-indicator active';
    
    if (isAfter) {
        targetElement.parentNode.insertBefore(indicator, targetElement.nextSibling);
    } else {
        targetElement.parentNode.insertBefore(indicator, targetElement);
    }
}

function showCategoryDropIndicator(targetElement, event) {
    // Remove any existing indicators first
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    const rect = targetElement.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const isAfter = event.clientY > midpoint;
    
    const indicator = document.createElement('div');
    indicator.className = 'drop-indicator active';
    indicator.style.margin = '10px 0';
    indicator.style.height = '4px';
    indicator.style.background = 'var(--button-primary)';
    indicator.style.borderRadius = '2px';
    indicator.style.boxShadow = '0 0 8px var(--button-primary)';
    indicator.style.animation = 'pulse 1.5s infinite';
    
    if (isAfter) {
        targetElement.parentNode.insertBefore(indicator, targetElement.nextSibling);
    } else {
        targetElement.parentNode.insertBefore(indicator, targetElement);
    }
}

function setupDeleteZone() {
    const deleteZone = document.getElementById('deleteZone');
    if (!deleteZone) return;
    
    deleteZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('hover');
    });

    deleteZone.addEventListener('dragleave', function(e) {
        this.classList.remove('hover');
    });

    deleteZone.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('hover');
        
        if (draggedData && draggedData.type === 'url') {
            const { urlId, sourceCategoryId } = draggedData;
            const category = categories.find(c => c.id === sourceCategoryId);
            const url = category?.urls.find(u => u.id === urlId);
            
            if (url && confirm(`${t('deleteLinkConfirm')} "${url.name}"?`)) {
                category.urls = category.urls.filter(u => u.id !== urlId);
                saveData();
                loadCategories();
            }
        }
    });
}

/* ================================
   UI RENDERING & UTILITIES
   ================================ */

function loadCategories() {
    const container = document.getElementById('categoriesContainer');
    const noInfoDiv = document.getElementById('noCategoriesInfo');
    
    if (!container) return;
    
    if (categories.length === 0) {
        container.innerHTML = '';
        if (noInfoDiv) noInfoDiv.style.display = 'block';
        return;
    }
    
    if (noInfoDiv) noInfoDiv.style.display = 'none';
    container.innerHTML = '';
    
    categories.forEach(category => {
        const categoryDiv = document.createElement('div');
        categoryDiv.className = 'category-box';
        categoryDiv.setAttribute('data-category-id', category.id);
        categoryDiv.draggable = true;
        
        categoryDiv.innerHTML = createCategoryHTML(category);
        
        // Add category drag events
        categoryDiv.addEventListener('dragstart', handleCategoryDragStart);
        categoryDiv.addEventListener('dragend', handleCategoryDragEnd);
        categoryDiv.addEventListener('dragover', handleDragOver);
        categoryDiv.addEventListener('drop', handleDrop);
        categoryDiv.addEventListener('dragleave', function(e) {
            if (!categoryDiv.contains(e.relatedTarget)) {
                categoryDiv.classList.remove('drag-over');
            }
        });
        
        container.appendChild(categoryDiv);
    });
}

function createCategoryHTML(category) {
    return `
        <div class="category-header">
            <h5 class="category-title" onclick="editCategoryName('${category.id}')" title="${t('editCategory')}">
                ${category.name}
            </h5>
            <div class="d-flex gap-1">
                <button class="btn-icon btn-primary" onclick="addUrl('${category.id}')" title="${t('addLink')}">
                    <i class="ti ti-plus"></i>
                </button>
                <button class="btn-icon btn-danger" onclick="deleteCategory('${category.id}')" title="${t('deleteCategory')}">
                    <i class="ti ti-trash"></i>
                </button>
            </div>
        </div>
        <div class="urls-grid">
            ${category.urls.length === 0 ? 
                `<div class="empty-state"><i class="ti ti-link"></i><p>${t('noLinksText')}</p></div>` :
                category.urls.map(url => createUrlHTML(url, category.id)).join('')
            }
        </div>
    `;
}

function createUrlHTML(url, categoryId) {
    return `
        <div class="url-item" draggable="true" 
             data-url-id="${url.id}" data-category-id="${categoryId}"
             ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)">
            <img src="https://www.google.com/s2/favicons?domain=${getDomain(url.url)}" 
                 class="url-icon" onerror="this.src='https://www.google.com/s2/favicons?domain=google.com'">
            <a href="${url.url}" target="_blank" class="url-link" onclick="handleLinkClick(event, '${url.url}')">${url.name}</a>
            <button class="btn-icon url-edit-btn" onclick="editUrl('${categoryId}', '${url.id}'); event.stopPropagation();" title="${t('editLink')}">
                <i class="ti ti-edit"></i>
            </button>
        </div>
    `;
}

/* ================================
   UTILITY FUNCTIONS
   ================================ */

function generateNameFromUrl(url) {
    try {
        const domain = new URL(url.startsWith('http') ? url : 'https://' + url).hostname.replace('www.', '');
        return domain.charAt(0).toUpperCase() + domain.slice(1);
    } catch {
        return url;
    }
}

function getDomain(url) {
    try {
        const fullUrl = url.startsWith('http') ? url : 'https://' + url;
        return new URL(fullUrl).hostname;
    } catch {
        return 'google.com';
    }
}

function saveData() {
    localStorage.setItem('startpage-categories', JSON.stringify(categories));
    localStorage.setItem('startpage-notes', notes);
    localStorage.setItem('startpage-theme', theme);
    localStorage.setItem('startpage-language', language);
    localStorage.setItem('startpage-search-engine', searchEngine);
    localStorage.setItem('startpage-background-image', backgroundImage);
}

/* ================================
   NOTES & CLOCK
   ================================ */

function loadNotes() {
    const notesArea = document.getElementById('notesArea');
    if (!notesArea) return;
    
    notesArea.value = notes;
    
    // Auto-resize function for textarea
    function autoResize(el) {
        // Reset the height to calculate correctly
        el.style.height = 'auto';
        // Set the height to scrollHeight which is the full content height
        el.style.height = el.scrollHeight + 'px';
    }
    
    // Initial resize
    autoResize(notesArea);
    
    notesArea.addEventListener('input', function() {
        notes = this.value;
        localStorage.setItem('startpage-notes', notes);
        // Resize on input
        autoResize(this);
    });
    
    // Also resize on window resize to handle edge cases
    window.addEventListener('resize', function() {
        autoResize(notesArea);
    });
}

function updateClock() {
    const timeElement = document.getElementById('currentTime');
    const dateElement = document.getElementById('currentDate');
    
    if (!timeElement || !dateElement) return;
    
    const now = new Date();
    const timeOptions = { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false 
    };
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    
    const locale = language === 'en' ? 'en-US' : language + '-' + language.toUpperCase();
    
    try {
        const timeString = now.toLocaleTimeString(locale, timeOptions);
        const dateString = now.toLocaleDateString(locale, dateOptions);
        
        timeElement.textContent = timeString;
        dateElement.textContent = dateString;
    } catch (error) {
        // Fallback to English if locale is not supported
        const timeString = now.toLocaleTimeString('en-US', timeOptions);
        const dateString = now.toLocaleDateString('en-US', dateOptions);
        
        timeElement.textContent = timeString;
        dateElement.textContent = dateString;
    }
}

/* ================================
   BACKGROUND IMAGE FUNCTIONALITY
   ================================ */

function setBackgroundImage() {
    const bodyHtml = `
        <input type="text" class="form-control-custom" id="backgroundImageInput" 
               placeholder="${t('enterImageUrl')}" value="${backgroundImage}" autofocus>
        <div class="mt-3">
            <button class="btn btn-danger btn-sm" onclick="removeBackgroundImage(); closeModal()" title="${t('removeBackground')}">
                <i class="ti ti-trash"></i> ${t('removeBackground')}
            </button>
        </div>
    `;
    
    showModal(t('setBackground'), bodyHtml, function() {
        const urlInput = document.getElementById('backgroundImageInput');
        if (urlInput) {
            const imageUrl = urlInput.value.trim();
            if (imageUrl) {
                // Test if the image loads correctly
                const img = new Image();
                img.onload = function() {
                    // Image loaded successfully
                    backgroundImage = imageUrl;
                    document.body.style.backgroundImage = `url(${backgroundImage})`;
                    document.body.classList.add('has-bg-image');
                    saveData();
                };
                img.onerror = function() {
                    alert(t('invalidImageUrl'));
                };
                img.src = imageUrl;
            } else {
                removeBackgroundImage();
            }
        }
    });
    
    const menu = document.getElementById('profileMenu');
    if (menu) menu.classList.remove('active');
}

function setBackgroundImageIfExists() {
    if (backgroundImage && backgroundImage.trim() !== '') {
        document.body.style.backgroundImage = `url(${backgroundImage})`;
        document.body.classList.add('has-bg-image');
    } else {
        removeBackgroundImage();
    }
}

function removeBackgroundImage() {
    backgroundImage = '';
    document.body.style.backgroundImage = '';
    document.body.classList.remove('has-bg-image');
    saveData();
}

/* ================================
   CALENDAR FUNCTIONALITY
   ================================ */

let currentDate = new Date();

function initializeCalendar() {
    renderCalendar(currentDate);
    
    // Set up event listeners for month navigation
    const prevMonthBtn = document.getElementById('prevMonth');
    const nextMonthBtn = document.getElementById('nextMonth');
    
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar(currentDate);
        });
    }
    
    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar(currentDate);
        });
    }
}

function renderCalendar(date) {
    const calendarContainer = document.getElementById('calendarContainer');
    const calendarTitle = document.getElementById('calendarTitle');
    
    if (!calendarContainer || !calendarTitle) return;
    
    const year = date.getFullYear();
    const month = date.getMonth();
    const today = new Date();
    
    // Format the month name based on the current language
    const locale = language === 'en' ? 'en-US' : language + '-' + language.toUpperCase();
    let monthName;
    
    try {
        monthName = date.toLocaleString(locale, { month: 'long' });
    } catch (error) {
        // Fallback to English
        monthName = date.toLocaleString('en-US', { month: 'long' });
    }
    
    calendarTitle.textContent = `${monthName} ${year}`;
    
    // Clear previous calendar
    calendarContainer.innerHTML = '';
    
    // Add day names - starting from Monday (1) to Sunday (0)
    for (let i = 1; i <= 7; i++) {
        const dayIndex = i % 7; // This will convert 7 to 0 (Sunday)
        const dayName = document.createElement('div');
        dayName.className = 'calendar-day-name';
        dayName.textContent = t(`day${dayIndex}`);
        calendarContainer.appendChild(dayName);
    }
    
    // Get the first day of the month and the last day
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Get the day of the week of the first day (0 is Sunday, 6 is Saturday)
    // Convert to Monday-based index (0 is Monday, 6 is Sunday)
    let firstDayIndex = firstDay.getDay(); // 0=Sunday, 1=Monday, ...
    firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // Convert to 0=Monday, 6=Sunday
    
    // Get the number of days in the previous month
    const prevLastDay = new Date(year, month, 0);
    const prevDaysCount = prevLastDay.getDate();
    
    // Get the number of days in the current month
    const daysInMonth = lastDay.getDate();
    
    // Add days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
        const day = document.createElement('div');
        day.className = 'calendar-day other-month';
        day.textContent = prevDaysCount - i;
        calendarContainer.appendChild(day);
    }
    
    // Add days of current month
    for (let i = 1; i <= daysInMonth; i++) {
        const day = document.createElement('div');
        day.className = 'calendar-day';
        day.textContent = i;
        
        // Check if it's today
        if (year === today.getFullYear() && month === today.getMonth() && i === today.getDate()) {
            day.classList.add('today');
        }
        
        calendarContainer.appendChild(day);
    }
    
    // Add days from next month to complete the grid
    const totalCells = Math.ceil((firstDayIndex + daysInMonth) / 7) * 7;
    const nextDays = totalCells - (firstDayIndex + daysInMonth);
    
    for (let i = 1; i <= nextDays; i++) {
        const day = document.createElement('div');
        day.className = 'calendar-day other-month';
        day.textContent = i;
        calendarContainer.appendChild(day);
    }
}

// Add calendar initialization to the app initialization
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    initializeCalendar();
});