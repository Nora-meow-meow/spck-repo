    const SAVED_KEY = "weathermaps_saved_places";
    const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

    const ORIGINS = {
    hanoi: { lat: 21.0285, lng: 105.8542 },
    danang: { lat: 16.0544, lng: 108.2022 },
    hcm: { lat: 10.8231, lng: 106.6297 },
    };

    const REGION_EMOJI = {
    Bắc: "🌸",
    Trung: "🏮",
    Nam: "🌼",
    };

    let placesData = [];
    let activeRegion = "all";
    let selectedId = null;

    function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    function getSavedIds() {
    try {
        const list = JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
        return new Set(list.map((item) => item.id));
    } catch {
        return new Set();
    }
    }

    function toggleSavePlace(place) {
    let list = [];
    try {
        list = JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
    } catch {
        list = [];
    }

    const exists = list.some((item) => item.id === place.id);
    if (exists) {
        list = list.filter((item) => item.id !== place.id);
    } else {
        list.push({ id: place.id, name: place.name, region: place.region, lat: place.lat, lng: place.lng });
    }
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
    renderGrid();
    }

    async function fetchTemperatures() {
    if (!placesData.length) return;
    const lats = placesData.map((p) => p.lat).join(",");
    const lngs = placesData.map((p) => p.lng).join(",");
    const url = `${WEATHER_API}?latitude=${lats}&longitude=${lngs}&current=temperature_2m`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        const list = Array.isArray(data) ? data : [data];
        placesData = placesData.map((place, idx) => ({
        ...place,
        temp: list[idx]?.current?.temperature_2m !== undefined
            ? Math.round(list[idx].current.temperature_2m)
            : null,
        }));
        renderGrid();
    } catch {
        // Giữ trạng thái hiển thị mặc định nếu offline
    }
    }

    function renderGrid() {
    const grid = document.getElementById("placesGrid");
    const originKey = document.getElementById("originSelect").value;
    const origin = ORIGINS[originKey] || ORIGINS.hcm;
    const query = document.getElementById("searchPlacesInput").value.trim().toLowerCase();
    const savedIds = getSavedIds();

    const filtered = placesData.filter((p) => {
        const matchRegion = activeRegion === "all" || p.region === activeRegion;
        const matchText = !query || p.name.toLowerCase().includes(query) || (p.desc || "").toLowerCase().includes(query);
        return matchRegion && matchText;
    });

    if (!filtered.length) {
        grid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--wm-muted);">Không tìm thấy điểm du xuân phù hợp.</p>`;
        return;
    }

    grid.innerHTML = filtered
        .map((place) => {
        const km = calcDistanceKm(origin.lat, origin.lng, place.lat, place.lng);
        const isSaved = savedIds.has(place.id);
        const isSelected = selectedId === place.id;
        const tempText = place.temp !== null && place.temp !== undefined ? `${place.temp}°C` : "--°C";
        const isWarm = place.temp !== null && place.temp >= 26;

        return `
            <article class="place-card ${isSelected ? "is-selected" : ""}" data-id="${place.id}">
            <div class="place-thumb">
                <span class="place-emoji">${REGION_EMOJI[place.region] || "📍"}</span>
                <span class="place-region-tag">Miền ${place.region}</span>
            </div>
            <div class="place-body">
                <h3 class="place-title">${place.name}</h3>
                <div class="place-distance">Khoảng cách: ${km} km</div>
                <p class="place-tips">Check-in tips: ${place.desc || "Khám phá điểm du xuân ngày Tết."}</p>
            </div>
            <div class="place-footer">
                <span class="temp-pill ${isWarm ? "warm" : ""}">${tempText}</span>
                <button class="fav-btn ${isSaved ? "saved" : ""}" type="button" title="Lưu địa điểm">${isSaved ? "♥" : "♡"}</button>
            </div>
            </article>`;
        })
        .join("");

    grid.querySelectorAll(".place-card").forEach((card) => {
        const id = card.dataset.id;
        const place = placesData.find((p) => p.id === id);
        card.addEventListener("click", () => {
        selectedId = id;
        renderGrid();
        });
        card.querySelector(".fav-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        if (place) toggleSavePlace(place);
        });
    });
    }

    async function initPlaces() {
    try {
        const res = await fetch("data/places.json");
        placesData = await res.json();
    } catch {
        placesData = [
        { id: "hanoi", name: "Hà Nội", region: "Bắc", lat: 21.0285, lng: 105.8542, desc: "Khám phá phố cổ, Hồ Gươm." },
        { id: "danang", name: "Đà Nẵng", region: "Trung", lat: 16.0544, lng: 108.2022, desc: "Làng hoa & cầu Rồng." },
        { id: "hcm", name: "TP. Hồ Chí Minh", region: "Nam", lat: 10.8231, lng: 106.6297, desc: "Đường hoa Nguyễn Huệ." },
        ];
    }
    renderGrid();
    fetchTemperatures();
    }

    document.addEventListener("DOMContentLoaded", () => {
    initPlaces();

    document.querySelectorAll("#regionGroup .region-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
        document.querySelectorAll("#regionGroup .region-chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeRegion = btn.dataset.region;
        renderGrid();
        });
    });

    document.getElementById("originSelect").addEventListener("change", renderGrid);
    document.getElementById("searchPlacesInput").addEventListener("input", renderGrid);
    });