    const SESSION_KEY = "weathermaps_current_user";
    const SAVED_KEY = "weathermaps_saved_places";

    const WEATHER_API = "https://api.open-meteo.com/v1/forecast";
    const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

    const FALLBACK_PLACES = [
    { id: "hanoi", name: "Hà Nội", region: "Bắc", lat: 21.0285, lng: 105.8542, desc: "Dạo Hồ Gươm, phố cổ ngày Tết." },
    { id: "danang", name: "Đà Nẵng", region: "Trung", lat: 16.0544, lng: 108.2022, desc: "Đường hoa Bạch Đằng, cầu Rồng." },
    { id: "hcm", name: "TP. Hồ Chí Minh", region: "Nam", lat: 10.8231, lng: 106.6297, desc: "Đường hoa Nguyễn Huệ rực rỡ." }
    ];

    let allPlaces = [];
    let activeRegion = "all";
    let currentSelectedPlace = null;
    let map;
    let markersLayer;

    // ===== TIỆN ÍCH HIỂN THỊ =====
    function showStatus(msg, type = "success") {
    const el = document.getElementById("statusAlert");
    el.textContent = msg;
    el.className = `wm-alert show wm-alert-${type}`;
    clearTimeout(window.__wmAlertTimer);
    window.__wmAlertTimer = setTimeout(() => {
        el.className = "wm-alert";
    }, 3000);
    }

    function mapWeatherCode(code) {
    if (code === 0) return { icon: "☀️", text: "Trời quang" };
    if ([1, 2, 3].includes(code)) return { icon: "⛅", text: "Có mây" };
    if ([45, 48].includes(code)) return { icon: "🌫️", text: "Sương mù" };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { icon: "🌧️", text: "Có mưa" };
    if ([95, 96, 99].includes(code)) return { icon: "⛈️", text: "Dông lốc" };
    return { icon: "🌤️", text: "Dễ chịu" };
    }

    function getOutfitTip(temp, weatherCode) {
    const rainy = [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(weatherCode);
    let tip = "";
    if (temp < 18) {
        tip = "Trời se lạnh: nên mặc áo khoác ấm, áo dài lót nỉ hoặc phối khăn choàng màu sắc tươi vui.";
    } else if (temp <= 25) {
        tip = "Thời tiết mát mẻ dễ chịu: rất đẹp để mặc áo dài truyền thống hoặc đồ du xuân gọn nhẹ.";
    } else {
        tip = "Trời ấm/nắng: chọn trang phục thoáng mát, mang theo kính râm và kem chống nắng khi đi chơi Tết.";
    }
    if (rainy) tip += " Có khả năng mưa, nhớ mang theo ô (dù) nhỏ nhé!";
    return tip;
    }

    // ===== HEADER TÀI KHOẢN =====
    function renderAuthHeader() {
    const box = document.getElementById("authActions");
    const user = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");

    if (user) {
        box.innerHTML = `
        <span class="user-pill">Xin chào, ${user.fullName}</span>
        <button id="logoutBtn" class="wm-btn wm-btn-outline" type="button">Đăng xuất</button>
        `;
        document.getElementById("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        renderAuthHeader();
        showStatus("Bạn đã đăng xuất khỏi tài khoản.");
        });
    } else {
        box.innerHTML = `
        <a href="login.html" class="wm-btn wm-btn-outline">Đăng nhập</a>
        <a href="register.html" class="wm-btn wm-btn-primary">Đăng ký</a>
        `;
    }
    }

    // ===== BẢN ĐỒ LEAFLET =====
    function initMap() {
    map = L.map("map").setView([16.0544, 108.2022], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
    }

    function getRegionColor(region) {
    if (region === "Bắc") return "#E65747";
    if (region === "Trung") return "#F5C46B";
    return "#90DCCA";
    }

    function renderMarkers() {
    markersLayer.clearLayers();
    const filtered =
        activeRegion === "all"
        ? allPlaces
        : allPlaces.filter((p) => p.region === activeRegion);

    document.getElementById("markerCount").textContent = `${filtered.length} điểm du xuân`;

    filtered.forEach((place) => {
        const marker = L.circleMarker([place.lat, place.lng], {
        radius: 9,
        fillColor: getRegionColor(place.region),
        color: "#2D2A26",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
        }).addTo(markersLayer);

        marker.bindPopup(`<strong>${place.name}</strong> (${place.region})<br>${place.desc || ""}`);
        marker.on("click", () => selectPlace(place));
    });
    }

    // ===== LẤY DỮ LIỆU ĐỊA ĐIỂM TỪ JSON =====
    async function loadPlaces() {
    try {
        const res = await fetch("data/places.json");
        if (!res.ok) throw new Error("Không tải được places.json");
        allPlaces = await res.json();
    } catch (err) {
        console.warn("Dùng dữ liệu địa điểm dự phòng:", err);
        allPlaces = FALLBACK_PLACES;
    }
    renderMarkers();
    if (allPlaces.length > 0) {
        selectPlace(allPlaces[0]);
    }
    }

    // ===== GỌI OPEN-METEO API THỜI TIẾT =====
    async function selectPlace(place) {
    currentSelectedPlace = place;
    map.flyTo([place.lat, place.lng], 8, { duration: 0.8 });

    document.getElementById("weatherTitle").textContent = `Thời tiết tại ${place.name}`;
    document.getElementById("weatherDesc").textContent = "Đang tải từ Open-Meteo...";

    const url = `${WEATHER_API}?latitude=${place.lat}&longitude=${place.lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FBangkok&forecast_days=5`;

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Lỗi API thời tiết");
        const data = await res.json();

        const cur = data.current;
        const temp = Math.round(cur.temperature_2m);
        const info = mapWeatherCode(cur.weather_code);

        currentSelectedPlace = { ...place, lastTemp: temp };

        document.getElementById("weatherIcon").textContent = info.icon;
        document.getElementById("weatherTemp").textContent = `${temp}°C`;
        document.getElementById("weatherDesc").textContent = info.text;
        document.getElementById("weatherHumidity").textContent = `${cur.relative_humidity_2m}%`;
        document.getElementById("weatherWind").textContent = `${cur.wind_speed_10m} km/h`;
        document.getElementById("outfitTip").textContent = getOutfitTip(temp, cur.weather_code);

        // Dự báo 5 ngày
        const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
        const fcRow = document.getElementById("forecastRow");
        fcRow.innerHTML = data.daily.time
        .map((dateStr, i) => {
            const d = new Date(dateStr);
            const dayLabel = i === 0 ? "H.nay" : dayNames[d.getDay()];
            const fcInfo = mapWeatherCode(data.daily.weather_code[i]);
            const minT = Math.round(data.daily.temperature_2m_min[i]);
            const maxT = Math.round(data.daily.temperature_2m_max[i]);
            return `
            <div class="forecast-item">
                <div class="fc-day">${dayLabel}</div>
                <div class="fc-icon">${fcInfo.icon}</div>
                <div class="fc-temp">${minT}°–${maxT}°</div>
            </div>`;
        })
        .join("");
    } catch (err) {
        console.error(err);
        document.getElementById("weatherDesc").textContent = "Không tải được thời tiết";
        showStatus("Không kết nối được Open-Meteo API.", "error");
    }
    }

    // ===== TÌM KIẾM ĐỊA ĐIỂM (GEOCODING API) =====
    async function searchCity(query) {
    const url = `${GEO_API}?name=${encodeURIComponent(query)}&count=1&language=vi&format=json`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (!data.results || data.results.length === 0) {
        showStatus(`Không tìm thấy địa điểm "${query}".`, "error");
        return;
        }
        const loc = data.results[0];
        const customPlace = {
        id: `geo_${loc.id}`,
        name: loc.name,
        region: loc.country || "Tìm kiếm",
        lat: loc.latitude,
        lng: loc.longitude,
        desc: "Kết quả tìm kiếm từ Open-Meteo Geocoding.",
        };
        selectPlace(customPlace);
        L.marker([customPlace.lat, customPlace.lng])
        .addTo(markersLayer)
        .bindPopup(`<strong>${customPlace.name}</strong>`)
        .openPopup();
    } catch (err) {
        console.error(err);
        showStatus("Lỗi khi tìm kiếm địa điểm.", "error");
    }
    }

    // ===== LƯU LỊCH TRÌNH (LOCALSTORAGE) =====
    function getSavedPlaces() {
    try {
        return JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
    } catch {
        return [];
    }
    }

    function renderSavedList() {
    const listEl = document.getElementById("savedList");
    const saved = getSavedPlaces();

    if (saved.length === 0) {
        listEl.innerHTML = `<li class="saved-empty">Chưa có địa điểm nào được lưu.</li>`;
        return;
    }

    listEl.innerHTML = saved
        .map(
        (item) => `
        <li class="saved-item">
            <span class="saved-item-name" data-id="${item.id}">
            ${item.name} ${item.lastTemp !== undefined ? `(${item.lastTemp}°C)` : ""}
            </span>
            <button class="btn-remove" data-remove="${item.id}" type="button">Xóa</button>
        </li>`
        )
        .join("");

    listEl.querySelectorAll("[data-id]").forEach((el) => {
        el.addEventListener("click", () => {
        const target = saved.find((s) => s.id === el.dataset.id);
        if (target) selectPlace(target);
        });
    });

    listEl.querySelectorAll("[data-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
        const updated = saved.filter((s) => s.id !== btn.dataset.remove);
        localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
        renderSavedList();
        });
    });
    }

    // ===== KHỞI TẠO =====
    document.addEventListener("DOMContentLoaded", () => {
    renderAuthHeader();
    initMap();
    loadPlaces();
    renderSavedList();

    document.querySelectorAll("#regionFilters .region-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
        document.querySelectorAll("#regionFilters .region-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeRegion = btn.dataset.region;
        renderMarkers();
        });
    });

    document.getElementById("searchForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const q = document.getElementById("searchInput").value.trim();
        if (q) searchCity(q);
    });

    document.getElementById("savePlaceBtn").addEventListener("click", () => {
        if (!currentSelectedPlace) return;
        const saved = getSavedPlaces();
        if (saved.some((s) => s.id === currentSelectedPlace.id)) {
        showStatus(`${currentSelectedPlace.name} đã có trong danh sách lưu.`);
        return;
        }
        saved.push(currentSelectedPlace);
        localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
        renderSavedList();
        showStatus(`Đã lưu ${currentSelectedPlace.name} vào lịch trình du xuân!`);
    });
    });