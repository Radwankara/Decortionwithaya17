import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, collection, onSnapshot, addDoc, deleteDoc, query, orderBy } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';

const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'aya-decor-store';

let isAdmin = false;
let tempVideoBase64 = "";
let tempProductImgBase64 = "";
let user = null;

// State management
let state = {
    config: { siteName: "Decortionwithaya", heroTitle: "لمسات ملكية لمنزلك", wa: "201090551701", ig: "#" },
    products: [],
    videos: [],
    reviews: [],
    about: "نحن في Decortionwithaya نصنع القطع بكل حب لتناسب ذوقك الرفيع وتضفي لمسة من الفخامة على منزلك.",
    cart: []
};

// Auth and Sync
const initAuth = async () => {
    await signInAnonymously(auth);
    onAuthStateChanged(auth, (u) => {
        user = u;
        if (user) setupSync();
    });
};

const setupSync = () => {
    // Sync Config
    onSnapshot(doc(db, 'artifacts', appId, 'public', 'config'), (snap) => {
        if (snap.exists()) {
            state.config = snap.data();
            render();
        } else {
            setDoc(doc(db, 'artifacts', appId, 'public', 'config'), state.config);
        }
    });

    // Sync Products
    onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'products'), (snap) => {
        state.products = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        render();
    });

    // Sync Videos
    onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'videos'), (snap) => {
        state.videos = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        render();
    });

    // Sync Reviews
    onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'reviews'), (snap) => {
        state.reviews = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        // Sort by timestamp if exists
        state.reviews.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        render();
    });
};

window.showPage = (id) => {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
};

window.scrollToShop = () => {
    window.showPage('home');
    document.getElementById('shopSection').scrollIntoView({ behavior: 'smooth' });
};

window.togglePanel = (id) => {
    document.getElementById(id).classList.toggle('active');
};

window.checkAdmin = () => {
    const p = prompt("كلمة مرور الإدارة:");
    if (p === "aya204060") {
        isAdmin = true;
        window.togglePanel('adminPanel');
        render();
    } else if (p !== null) alert("كلمة المرور خاطئة!");
};

window.handleFileUpload = (input, type) => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        if (type === 'video') {
            tempVideoBase64 = e.target.result;
            document.getElementById('videoStatus').innerText = "تم رفع الفيديو بنجاح ✅";
        } else {
            tempProductImgBase64 = e.target.result;
            document.getElementById('productImgStatus').innerText = "تم رفع الصورة بنجاح ✅";
        }
    };
    reader.readAsDataURL(file);
};

window.saveVideo = async () => {
    if (!user) return;
    const title = document.getElementById('admVideoTitle').value;
    if (!tempVideoBase64) return alert("اختاري فيديو أولاً");
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'videos'), {
        src: tempVideoBase64,
        title: title || "فيديو جديد",
        timestamp: Date.now()
    });
    tempVideoBase64 = "";
    document.getElementById('admVideoTitle').value = "";
    document.getElementById('videoStatus').innerText = "";
    alert("تمت الإضافة!");
};

window.saveProduct = async () => {
    if (!user) return;
    const n = document.getElementById('admPName').value;
    const p = document.getElementById('admPPrice').value;
    const d = document.getElementById('admPDesc').value;
    if (!n || !p || !tempProductImgBase64) return alert("أكملي بيانات المنتج");
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'products'), {
        name: n,
        price: parseInt(p),
        desc: d || "لم يتم إضافة وصف",
        img: tempProductImgBase64,
        timestamp: Date.now()
    });
    tempProductImgBase64 = "";
    document.getElementById('admPName').value = "";
    document.getElementById('admPPrice').value = "";
    document.getElementById('admPDesc').value = "";
    document.getElementById('productImgStatus').innerText = "";
    alert("تمت الإضافة!");
};

window.addReview = async () => {
    if (!user) return;
    const name = document.getElementById('revName').value;
    const text = document.getElementById('revText').value;
    if (!name || !text) return alert("اكتبي اسمك ورأيكِ");
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'reviews'), {
        name,
        text,
        date: new Date().toLocaleDateString(),
        timestamp: Date.now()
    });
    document.getElementById('revName').value = "";
    document.getElementById('revText').value = "";
};

window.deleteItem = async (type, id) => {
    if (!user) return;
    if (confirm("هل أنتِ متأكدة من الحذف؟")) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', type, id));
    }
};

window.updateSiteGeneral = async () => {
    if (!user) return;
    const newName = document.getElementById('admSiteName').value;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'config'), { siteName: newName });
    alert("تم التحديث");
};

function render() {
    const cfg = state.config;
    document.getElementById('siteTitleTag').innerText = cfg.siteName;
    document.getElementById('siteLogoName').innerText = cfg.siteName;
    document.getElementById('heroTitle').innerText = cfg.heroTitle;
    document.getElementById('aboutTitle').innerText = "عن " + cfg.siteName;
    document.getElementById('aboutContent').innerText = state.about;

    document.getElementById('admSiteName').value = cfg.siteName;

    // Render Products
    const grid = document.getElementById('productGrid');
    grid.innerHTML = state.products.length ? state.products.map(p => `
        <div class="product-card animate__animated animate__fadeInUp">
            <img src="${p.img}">
            <div class="product-info">
                <h3>${p.name}</h3>
                <p class="product-desc">${p.desc}</p>
                <p style="color:var(--gold); font-weight:bold;">${p.price} ج.م</p>
                <button class="btn" onclick="addToCart('${p.id}')">إضافة للسلة</button>
            </div>
        </div>
    `).join('') : '<div class="empty-msg">المتجر بانتظار منتجاتكِ الجميلة..</div>';

    // Render Videos
    const vGrid = document.getElementById('videoContainer');
    vGrid.innerHTML = state.videos.length ? state.videos.map(v => `
        <div class="video-card">
            <div class="video-container">
                <video src="${v.src}" controls></video>
            </div>
            <div class="video-info">${v.title}</div>
        </div>
    `).join('') : '<div class="empty-msg">لا توجد فيديوهات حالياً..</div>';

    // Render Reviews
    document.getElementById('reviewsList').innerHTML = state.reviews.map(r => `
        <div style="background:white; padding:15px; border-radius:10px; margin-bottom:15px; box-shadow:0 2px 5px rgba(0,0,0,0.05)">
            <strong>${r.name}</strong> <small style="color:#aaa; float:left">${r.date}</small>
            <p style="margin-top:8px; color:#555">${r.text}</p>
            ${isAdmin ? `<button class="btn-danger" style="margin-top:5px" onclick="deleteItem('reviews', '${r.id}')">حذف الرأي</button>` : ''}
        </div>
    `).join('');

    // Admin Panel Sync
    document.getElementById('admProductList').innerHTML = state.products.map(p => `
        <div class="admin-item">
            <div style="display:flex; align-items:center; gap:10px;">
                <img src="${p.img}"> <span>${p.name}</span>
            </div>
            <button class="btn-danger" onclick="deleteItem('products', '${p.id}')">حذف</button>
        </div>
    `).join('');

    document.getElementById('admVideoList').innerHTML = state.videos.map(v => `
        <div class="admin-item">
            <span>${v.title}</span>
            <button class="btn-danger" onclick="deleteItem('videos', '${v.id}')">حذف</button>
        </div>
    `).join('');

    // Cart Sync
    document.getElementById('cartItems').innerHTML = state.cart.map((item, idx) => `
        <div style="display:flex; justify-content:space-between; margin-bottom:10px; align-items:center; background:#fefefe; padding:10px; border-radius:8px;">
            <div style="display:flex; align-items:center; gap:10px;">
                <img src="${item.img}" style="width:40px; height:40px; border-radius:5px;">
                <div>
                    <div style="font-size:0.9rem; font-weight:bold;">${item.name}</div>
                    <div style="color:var(--gold); font-size:0.8rem;">${item.price} ج.م</div>
                </div>
            </div>
            <i class="fa-solid fa-trash" onclick="removeFromCart(${idx})" style="color:#ff4444; cursor:pointer"></i>
        </div>
    `).join('');
    document.getElementById('cartCount').innerText = state.cart.length;
    document.getElementById('cartTotal').innerText = state.cart.reduce((s, i) => s + i.price, 0) + " ج.م";
}

window.addToCart = (id) => {
    const p = state.products.find(x => x.id === id);
    if (p) {
        state.cart.push({ ...p });
        render();
        window.togglePanel('cartPanel');
    }
};

window.removeFromCart = (idx) => {
    state.cart.splice(idx, 1);
    render();
};

window.userLogin = () => {
    const name = document.getElementById('userName').value;
    if (name) {
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('userProfile').style.display = 'block';
        document.getElementById('welcomeUser').innerText = "أهلاً، " + name;
    }
};

window.userLogout = () => {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('userProfile').style.display = 'none';
};

window.orderViaWA = () => {
    if (state.cart.length === 0) return alert("السلة فارغة!");
    let t = `مرحبا بك\nلقد قمت باختيار المنتجات التالية:\n`;
    state.cart.forEach((i, idx) => t += `${idx + 1}- ${i.name} (${i.price} ج.م)\n`);
    t += `\nالإجمالي: ${state.cart.reduce((s, i) => s + i.price, 0)} ج.م`;
    window.open(`https://wa.me/201090551701?text=${encodeURIComponent(t)}`);
};

// Start Everything
initAuth();