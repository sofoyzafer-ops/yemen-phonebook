let contacts = [];
let currentFilter = 'all';
let activeNetworks = new Set(['yemen-mobile', 'sabafon', 'mtn', 'you']);
let searchQuery = '';

const NETWORK_RULES = [
    { id: 'yemen-mobile', name: 'يمن موبايل', prefixes: ['71', '73', '77', '70'], color: '#1a5fb4' },
    { id: 'sabafon', name: 'سبأفون', prefixes: ['70', '71', '78'], color: '#ff7800' },
    { id: 'mtn', name: 'MTN', prefixes: ['72'], color: '#26a269' },
    { id: 'you', name: 'YOU', prefixes: ['75', '76'], color: '#9c27b0' }
];

const SAMPLE_DATA = [
    { name: "أحمد علي عبدالله", number: "771234567", network: "yemen-mobile" },
    { name: "محمد سالم الحسني", number: "701112233", network: "sabafon" },
    { name: "فاطمة أحمد الصنعاني", number: "722223344", network: "mtn" },
    { name: "خالد محمود الريمي", number: "753334455", network: "you" },
    { name: "عبدالرحمن سعيد", number: "734445566", network: "yemen-mobile" },
    { name: "سارة محمد القحطاني", number: "785556677", network: "sabafon" },
    { name: "علي حسن الجبواني", number: "726667788", network: "mtn" },
    { name: "نور الدين أحمد", number: "767778899", network: "you" },
    { name: "ياسر عبدالكريم", number: "718889900", network: "yemen-mobile" },
    { name: "هند صالح العمري", number: "709990011", network: "sabafon" },
    { name: "طارق محمود", number: "721112233", network: "mtn" },
    { name: "منى عبدالله السالم", number: "752223344", network: "you" },
    { name: "سامي علي الحضرمي", number: "773334455", network: "yemen-mobile" },
    { name: "جميلة أحمد الكبود", number: "784445566", network: "sabafon" },
    { name: "رامي سعيد البكري", number: "725556677", network: "mtn" },
    { name: "ليلى محمد اليافعي", number: "766667788", network: "you" },
    { name: "عمر فؤاد", number: "717778899", network: "yemen-mobile" },
    { name: "دينا خالد", number: "708889900", network: "sabafon" },
    { name: "باسم عبدالله", number: "729990011", network: "mtn" },
    { name: "رشا أحمد", number: "751112233", network: "you" },
    { name: "وليد سالم", number: "772223344", network: "yemen-mobile" },
    { name: "هالة محمد", number: "783334455", network: "sabafon" },
    { name: "فهد علي", number: "724445566", network: "mtn" },
    { name: "نادية عبدالرحمن", number: "755556677", network: "you" },
    { name: "مازن خالد", number: "716667788", network: "yemen-mobile" },
    { name: "أمل سعيد", number: "707778899", network: "sabafon" },
    { name: "هشام أحمد", number: "728889900", network: "mtn" },
    { name: "سحر محمد", number: "759990011", network: "you" },
    { name: "إبراهيم علي", number: "771112233", network: "yemen-mobile" },
    { name: "ريم عبدالله", number: "782223344", network: "sabafon" }
];

let db;
const DB_NAME = 'YemenPhonebookDB';
const DB_VERSION = 1;

document.addEventListener('DOMContentLoaded', () => {
    initDB().then(() => {
        loadContacts();
    });
    setupEventListeners();
});

function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearBtn');

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        clearBtn.style.display = searchQuery ? 'flex' : 'none';
        renderContacts();
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal(overlay.id);
        });
    });
}

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => { db = request.result; resolve(); };
        request.onupgradeneeded = (e) => {
            const database = e.target.result;
            if (!database.objectStoreNames.contains('contacts')) {
                const store = database.createObjectStore('contacts', { keyPath: 'id', autoIncrement: true });
                store.createIndex('name', 'name', { unique: false });
                store.createIndex('number', 'number', { unique: false });
                store.createIndex('network', 'network', { unique: false });
            }
        };
    });
}

function loadContacts() {
    showLoading(true);
    const transaction = db.transaction(['contacts'], 'readonly');
    const store = transaction.objectStore('contacts');
    const request = store.getAll();
    request.onsuccess = () => {
        contacts = request.result;
        if (contacts.length === 0) {
            loadSampleData();
            return;
        }
        updateStats();
        renderContacts();
        showLoading(false);
    };
    request.onerror = () => {
        showToast('خطأ في تحميل البيانات');
        showLoading(false);
    };
}

function saveContactsToDB(newContacts) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['contacts'], 'readwrite');
        const store = transaction.objectStore('contacts');
        const clearReq = store.clear();
        clearReq.onsuccess = () => {
            let count = 0;
            newContacts.forEach(contact => {
                const req = store.add(contact);
                req.onsuccess = () => {
                    count++;
                    if (count === newContacts.length) resolve();
                };
            });
            if (newContacts.length === 0) resolve();
        };
        clearReq.onerror = () => reject(clearReq.error);
    });
}

function addContact(contact) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['contacts'], 'readwrite');
        const store = transaction.objectStore('contacts');
        const request = store.add(contact);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function deleteContact(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['contacts'], 'readwrite');
        const store = transaction.objectStore('contacts');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

function detectNetwork(number) {
    const clean = number.replace(/\D/g, '');
    const prefix = clean.substring(0, 2);
    for (const rule of NETWORK_RULES) {
        if (rule.prefixes.includes(prefix)) return rule.id;
    }
    return 'yemen-mobile';
}

function getNetworkInfo(networkId) {
    return NETWORK_RULES.find(n => n.id === networkId) || NETWORK_RULES[0];
}

function setFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    renderContacts();
}

function toggleNetwork(networkId) {
    const badge = document.querySelector(`.net-badge[data-net="${networkId}"]`);
    if (activeNetworks.has(networkId)) {
        activeNetworks.delete(networkId);
        badge.classList.remove('active');
    } else {
        activeNetworks.add(networkId);
        badge.classList.add('active');
    }
    renderContacts();
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    searchQuery = '';
    document.getElementById('clearBtn').style.display = 'none';
    renderContacts();
}

function filterContacts() {
    let results = contacts;
    results = results.filter(c => activeNetworks.has(c.network));
    if (!searchQuery) return results;
    const q = searchQuery.toLowerCase();
    return results.filter(contact => {
        const nameMatch = contact.name.toLowerCase().includes(q);
        const numMatch = contact.number.includes(q);
        if (currentFilter === 'name') return nameMatch;
        if (currentFilter === 'number') return numMatch;
        return nameMatch || numMatch;
    });
}

function renderContacts() {
    const list = document.getElementById('contactsList');
    const emptyState = document.getElementById('emptyState');
    const resultsSection = document.getElementById('resultsSection');
    const filtered = filterContacts();
    document.getElementById('statResults').textContent = filtered.length;

    if (filtered.length === 0) {
        list.innerHTML = '';
        emptyState.style.display = 'block';
        resultsSection.style.display = 'none';
        return;
    }

    emptyState.style.display = 'none';
    resultsSection.style.display = 'block';

    list.innerHTML = filtered.map(contact => {
        const net = getNetworkInfo(contact.network);
        const initial = contact.name.charAt(0);
        const formattedNum = formatPhoneNumber(contact.number);
        return `
            <div class="contact-card ${contact.network}" onclick="showContactOptions(${contact.id})">
                <div class="contact-avatar ${contact.network}">${initial}</div>
                <div class="contact-info">
                    <div class="contact-name">${escapeHtml(contact.name)}</div>
                    <div class="contact-number">${formattedNum}</div>
                    <span class="network-tag ${contact.network}">${net.name}</span>
                </div>
                <div class="contact-actions">
                    <button class="action-btn call" onclick="event.stopPropagation(); callNumber('${contact.number}')">
                        <i class="fas fa-phone"></i>
                    </button>
                    <button class="action-btn whatsapp" onclick="event.stopPropagation(); openWhatsApp('${contact.number}')">
                        <i class="fab fa-whatsapp"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateStats() {
    document.getElementById('statTotal').textContent = contacts.length;
    document.getElementById('statResults').textContent = contacts.length;
}

function formatPhoneNumber(num) {
    const clean = num.replace(/\D/g, '');
    if (clean.length === 9) {
        return clean.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
    }
    return num;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function callNumber(number) {
    window.location.href = `tel:${number}`;
}

function openWhatsApp(number) {
    const clean = number.replace(/\D/g, '');
    window.open(`https://wa.me/967${clean}`, '_blank');
}

function showContactOptions(id) {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;
    const net = getNetworkInfo(contact.network);
    if (confirm(`حذف ${contact.name}؟\n\n${contact.name}\n${formatPhoneNumber(contact.number)}\n${net.name}`)) {
        deleteContact(id).then(() => {
            contacts = contacts.filter(c => c.id !== id);
            updateStats();
            renderContacts();
            showToast('تم الحذف بنجاح');
        });
    }
}

function openAddModal() {
    document.getElementById('addName').value = '';
    document.getElementById('addNumber').value = '';
    document.getElementById('addNetwork').value = 'auto';
    openModal('addModal');
}

function saveContact() {
    const name = document.getElementById('addName').value.trim();
    const number = document.getElementById('addNumber').value.trim();
    let network = document.getElementById('addNetwork').value;
    if (!name || !number) {
        showToast('الرجاء إدخال الاسم والرقم');
        return;
    }
    if (network === 'auto') network = detectNetwork(number);
    const contact = { name, number, network };
    addContact(contact).then(id => {
        contact.id = id;
        contacts.push(contact);
        updateStats();
        renderContacts();
        closeModal('addModal');
        showToast('تمت الإضافة بنجاح');
    }).catch(() => {
        showToast('خطأ في الحفظ');
    });
}

function openImportModal() {
    openModal('importModal');
}

function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const content = e.target.result;
        if (file.name.endsWith('.vcf')) parseVCF(content);
        else parseCSV(content);
    };
    reader.readAsText(file);
}

function parseCSV(text) {
    const lines = text.trim().split('\n');
    const newContacts = [];
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(',');
        if (parts.length >= 2) {
            const name = parts[0].trim();
            const number = parts[1].trim();
            if (name && number) {
                newContacts.push({ name, number, network: detectNetwork(number) });
            }
        }
    }
    if (newContacts.length > 0) importContacts(newContacts);
    else showToast('لم يتم العثور على بيانات صالحة');
}

function parseVCF(text) {
    const cards = text.split('BEGIN:VCARD');
    const newContacts = [];
    for (const card of cards) {
        const nameMatch = card.match(/FN[:;]([^\r\n]+)/);
        const telMatches = card.match(/TEL[^:]*:([^\r\n]+)/g);
        if (nameMatch && telMatches) {
            const name = nameMatch[1].trim();
            const number = telMatches[0].replace(/TEL[^:]*:/, '').trim();
            newContacts.push({ name, number, network: detectNetwork(number) });
        }
    }
    if (newContacts.length > 0) importContacts(newContacts);
    else showToast('لم يتم العثور على بيانات صالحة في VCF');
}

function importFromText() {
    const text = document.getElementById('pasteData').value.trim();
    if (!text) {
        showToast('الرجاء إدخال بيانات');
        return;
    }
    parseCSV(text);
}

function importContacts(newContacts) {
    showLoading(true);
    const merged = [...contacts, ...newContacts];
    saveContactsToDB(merged).then(() => {
        contacts = merged;
        updateStats();
        renderContacts();
        closeModal('importModal');
        showLoading(false);
        showToast(`تم استيراد ${newContacts.length} رقم بنجاح`);
    }).catch(() => {
        showLoading(false);
        showToast('خطأ في الاستيراد');
    });
}

function loadSampleData() {
    showLoading(true);
    const data = SAMPLE_DATA.map(c => ({
        ...c,
        network: c.network || detectNetwork(c.number)
    }));
    saveContactsToDB(data).then(() => {
        contacts = data.map((c, i) => ({ ...c, id: i + 1 }));
        updateStats();
        renderContacts();
        showLoading(false);
        showToast('تم تحميل البيانات التجريبية');
    }).catch(() => {
        showLoading(false);
        showToast('خطأ في التحميل');
    });
}

function exportData() {
    if (contacts.length === 0) {
        showToast('لا توجد بيانات للتصدير');
        return;
    }
    let csv = 'الاسم,الرقم,الشبكة\n';
    contacts.forEach(c => {
        const net = getNetworkInfo(c.network);
        csv += `"${c.name}","${c.number}","${net.name}"\n`;
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yemen_phonebook.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم التصدير بنجاح');
}

function openModal(id) {
    document.getElementById(id).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    document.body.style.overflow = '';
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

function showLoading(show) {
    document.getElementById('loading').classList.toggle('active', show);
}

function showTab(tab) {
    if (tab === 'home') {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.querySelectorAll('.nav-item')[0].classList.add('active');
    } else if (tab === 'about') {
        openModal('aboutModal');
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
