/* 달빛카페 메뉴판 - 메뉴, 검색·분류, 담기·합계, 후기 */

// ===== 메뉴 데이터 (메뉴를 바꿀 때는 여기만 고치면 됩니다) =====
const MENU = [
    { id: 1,  name: "아메리카노",     category: "커피",   price: 3500 },
    { id: 2,  name: "에스프레소",     category: "커피",   price: 4000 },
    { id: 3,  name: "바닐라 라떼",    category: "라떼",   price: 4000 },
    { id: 4,  name: "카라멜 마끼야또", category: "라떼",   price: 4000 },
    { id: 5,  name: "카페라떼",       category: "라떼",   price: 3500 },
    { id: 6,  name: "카푸치노",       category: "라떼",   price: 3500 },
    { id: 7,  name: "카페초코라떼",   category: "라떼",   price: 4000 },
    { id: 8,  name: "흑당버블티",     category: "논커피", price: 4500 },
    { id: 9,  name: "아이스티",       category: "논커피", price: 3500 },
    { id: 10, name: "레몬에이드",     category: "논커피", price: 4000 },
    { id: 11, name: "딸기 스무디",    category: "논커피", price: 5000 },
    { id: 12, name: "망고 스무디",    category: "논커피", price: 5000 },
    { id: 13, name: "메론 스무디",    category: "논커피", price: 5000 },
    { id: 14, name: "딸기요거트",     category: "논커피", price: 5000 },
    { id: 15, name: "망고요거트",     category: "논커피", price: 5000 },
    { id: 16, name: "딸기주스",       category: "논커피", price: 4500 }
];

const NICK_MAX = 10;
const REVIEW_MAX = 100;
const STORAGE_KEY = "moonCafeReviews";

// ===== 상태 =====
let currentCategory = "전체";
let currentQuery = "";
const cart = new Map(); // 메뉴 id -> 수량 (담은 순서가 유지됩니다)

// ===== 화면 요소 =====
const $ = (id) => document.getElementById(id);
const searchInput = $("search");
const categoryButtons = document.querySelectorAll(".category-btn");
const menuList = $("menu-list");
const menuEmpty = $("menu-empty");
const cartList = $("cart-list");
const cartEmpty = $("cart-empty");
const totalEl = $("total");
const reviewForm = $("review-form");
const nicknameInput = $("nickname");
const reviewText = $("review-text");
const reviewCount = $("review-count");
const reviewError = $("review-error");
const reviewList = $("review-list");
const reviewEmpty = $("review-empty");

// 3500 -> "3,500원"
function formatWon(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
}

function menuById(id) {
    return MENU.find((m) => m.id === id);
}

// ===== 메뉴 목록 (검색 + 분류를 함께 적용) =====
function matches(item) {
    if (currentCategory !== "전체" && item.category !== currentCategory) return false;
    const q = currentQuery.trim().toLowerCase();
    if (q === "") return true;
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
}

function renderMenu() {
    const items = MENU.filter(matches);
    menuList.replaceChildren();

    items.forEach((item, index) => {
        const li = document.createElement("li");
        li.className = "menu-item";
        // 위에서부터 차례로 올라오도록 줄마다 시작 시간을 조금씩 늦춤 (최대 0.3초)
        li.style.animationDelay = Math.min(index, 8) * 40 + "ms";

        const info = document.createElement("div");
        const name = document.createElement("div");
        name.className = "menu-name";
        name.textContent = item.name;
        const cat = document.createElement("span");
        cat.className = "menu-category";
        cat.textContent = item.category;
        info.append(name, cat);

        const price = document.createElement("div");
        price.className = "menu-price";
        price.textContent = formatWon(item.price);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "add-btn";
        btn.textContent = "담기";
        btn.setAttribute("aria-label", item.name + " 담기");
        btn.addEventListener("click", () => changeQty(item.id, 1));

        li.append(info, price, btn);
        menuList.appendChild(li);
    });

    menuEmpty.hidden = items.length > 0;
}

searchInput.addEventListener("input", () => {
    currentQuery = searchInput.value;
    renderMenu();
});

categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        currentCategory = btn.dataset.category;
        categoryButtons.forEach((b) => {
            b.setAttribute("aria-pressed", String(b === btn));
        });
        renderMenu();
    });
});

// ===== 담기 · 수량 · 합계 =====
// 같은 메뉴를 담으면 수량 +1, 수량이 0이 되면 목록에서 사라집니다.
let justAddedId = null; // 방금 새 줄로 담긴 메뉴 (이 줄만 올라오는 애니메이션)

function changeQty(id, delta) {
    justAddedId = delta > 0 && !cart.has(id) ? id : null;
    const next = (cart.get(id) || 0) + delta;
    if (next <= 0) {
        cart.delete(id);
    } else {
        cart.set(id, next);
    }
    renderCart();
}

function renderCart() {
    cartList.replaceChildren();
    let total = 0;

    cart.forEach((qty, id) => {
        const item = menuById(id);
        if (!item) return;
        total += item.price * qty;

        const li = document.createElement("li");
        li.className = "cart-item";
        if (id === justAddedId) li.classList.add("enter");

        const name = document.createElement("span");
        name.className = "cart-name";
        name.textContent = item.name;

        const qtyBox = document.createElement("div");
        qtyBox.className = "qty";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.textContent = "−";
        minus.setAttribute("aria-label", item.name + " 하나 빼기");
        minus.addEventListener("click", () => changeQty(id, -1));

        const num = document.createElement("span");
        num.className = "qty-num";
        num.textContent = String(qty);

        const plus = document.createElement("button");
        plus.type = "button";
        plus.textContent = "+";
        plus.setAttribute("aria-label", item.name + " 하나 더하기");
        plus.addEventListener("click", () => changeQty(id, 1));

        qtyBox.append(minus, num, plus);

        const sub = document.createElement("p");
        sub.className = "cart-sub";
        sub.textContent = formatWon(item.price) + " × " + qty + " = " + formatWon(item.price * qty);

        li.append(name, qtyBox, sub);
        cartList.appendChild(li);
    });

    cartEmpty.hidden = cart.size > 0;
    totalEl.textContent = "합계: " + formatWon(total);
}

// ===== 후기 =====
// 최신 후기가 배열 맨 앞에 오도록 저장합니다.
let reviews = loadReviews();

function loadReviews() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data.filter(
            (r) => r && typeof r.nick === "string" && typeof r.text === "string"
        );
    } catch (e) {
        return []; // 저장소를 못 읽어도 페이지는 계속 동작합니다.
    }
}

function saveReviews() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch (e) {
        // 저장에 실패해도 화면에는 그대로 보입니다. (새로고침하면 사라질 수 있음)
    }
}

function formatDate(ts) {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "." + mm + "." + dd;
}

function renderReviews() {
    reviewList.replaceChildren();

    reviews.forEach((r) => {
        const li = document.createElement("li");
        li.className = "review-item";

        const head = document.createElement("div");
        head.className = "review-head";
        const nick = document.createElement("span");
        nick.className = "review-nick";
        nick.textContent = r.nick; // 입력한 글자 그대로 표시 (HTML로 해석하지 않음)
        const date = document.createElement("span");
        date.className = "review-date";
        date.textContent = formatDate(r.time);
        head.append(nick, date);

        const text = document.createElement("p");
        text.className = "review-text";
        text.textContent = r.text;

        li.append(head, text);
        reviewList.appendChild(li);
    });

    reviewEmpty.hidden = reviews.length > 0;
}

function showError(msg) {
    reviewError.textContent = msg;
    reviewError.hidden = false;
}

reviewText.addEventListener("input", () => {
    reviewCount.textContent = String(reviewText.value.length);
});

reviewForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nick = nicknameInput.value.trim();
    const text = reviewText.value.trim();

    // 둘 다 입력해야 등록됩니다.
    if (nick === "" && text === "") {
        showError("닉네임과 후기를 모두 입력해 주세요.");
        nicknameInput.focus();
        return;
    }
    if (nick === "") {
        showError("닉네임을 입력해 주세요.");
        nicknameInput.focus();
        return;
    }
    if (text === "") {
        showError("후기를 입력해 주세요.");
        reviewText.focus();
        return;
    }
    if (nick.length > NICK_MAX || text.length > REVIEW_MAX) {
        showError("닉네임은 " + NICK_MAX + "자, 후기는 " + REVIEW_MAX + "자 이내로 써 주세요.");
        return;
    }

    reviewError.hidden = true;
    reviews.unshift({ nick: nick, text: text, time: Date.now() }); // 새 후기가 맨 위
    saveReviews();
    renderReviews();
    reviewList.firstElementChild.classList.add("enter"); // 새 후기만 올라오며 나타남

    nicknameInput.value = "";
    reviewText.value = "";
    reviewCount.textContent = "0";
});

// ===== 처음 화면 =====
renderMenu();
renderCart();
renderReviews();
