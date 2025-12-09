// --- Global Variables ---
let songs = [];
let isGridView = false; // Tracks current view mode

// DOM Elements
const form = document.getElementById('songForm');
const list = document.getElementById('songList'); // Table body
const cardsContainer = document.getElementById('cardsView'); // Grid container
const tableView = document.getElementById('tableView'); // Table container
const submitBtn = document.getElementById('submitBtn');
const songIdInput = document.getElementById('songId');
const searchInput = document.getElementById('search');
const viewToggleBtn = document.getElementById('viewToggleBtn');
const sortRadios = document.querySelectorAll('input[name="sort"]');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Load from LocalStorage
    const storedData = localStorage.getItem('songs');
    if (storedData) {
        songs = JSON.parse(storedData);
    } else {
        songs = [];
    }

    // 2. Initial Render
    renderSongs();

    // 3. Setup Listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Search listener
    searchInput.addEventListener('input', renderSongs);

    // Toggle View listener
    viewToggleBtn.addEventListener('click', () => {
        isGridView = !isGridView;

        if (isGridView) {
            viewToggleBtn.innerHTML = '<i class="fas fa-list"></i> List View';
            tableView.classList.add('d-none');
            cardsContainer.classList.remove('d-none');
        } else {
            viewToggleBtn.innerHTML = '<i class="fas fa-th-large"></i> Card View';
            tableView.classList.remove('d-none');
            cardsContainer.classList.add('d-none');
        }
        renderSongs();
    });

    // Sort listener
    sortRadios.forEach(radio => {
        radio.addEventListener('change', renderSongs);
    });

    // Stop video when modal is closed
    const videoModal = document.getElementById('videoModal');
    videoModal.addEventListener('hidden.bs.modal', () => {
        document.getElementById('videoFrame').src = "";
    });
}

// --- Form Handling (Add / Edit) ---
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = document.getElementById('title').value;
    const url = document.getElementById('url').value;
    const rating = document.getElementById('rating').value;
    const id = songIdInput.value;

    // Extract YouTube ID
    const videoId = extractVideoID(url);
    if (!videoId) {
        alert("Invalid YouTube URL");
        return;
    }
    const thumbnail = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

    if (id) {
        // === UPDATE ===
        const index = songs.findIndex(song => song.id == id);
        if (index !== -1) {
            songs[index].title = title;
            songs[index].url = url;
            songs[index].rating = rating;
            songs[index].videoId = videoId;
            songs[index].thumbnail = thumbnail;
        }
        // Reset button state
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add';
        submitBtn.classList.replace('btn-warning', 'btn-success');
    } else {
        // === CREATE ===
        const song = {
            id: Date.now(),
            title: title,
            url: url,
            rating: rating,
            videoId: videoId,
            thumbnail: thumbnail,
            dateAdded: Date.now()
        };
        songs.push(song);
    }

    saveAndRender();
    form.reset();
    songIdInput.value = '';
});

// --- Helper: Extract YouTube ID ---
function extractVideoID(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

// --- Storage & Render ---
function saveAndRender() {
    localStorage.setItem('songs', JSON.stringify(songs));
    renderSongs();
}

function renderSongs() {
    // 1. Filter
    const term = searchInput.value.toLowerCase();
    let filteredSongs = songs.filter(song => song.title.toLowerCase().includes(term));

    // 2. Sort
    const sortValue = document.querySelector('input[name="sort"]:checked').value;

    filteredSongs.sort((a, b) => {
        if (sortValue === 'az') return a.title.localeCompare(b.title);
        if (sortValue === 'rating') return b.rating - a.rating; // Descending
        return b.dateAdded - a.dateAdded; // Default: Newest first
    });

    // 3. Render appropriate view
    if (isGridView) {
        renderCardsView(filteredSongs);
    } else {
        renderTableView(filteredSongs);
    }
}

// --- Render: Table View ---
function renderTableView(data) {
    list.innerHTML = '';
    data.forEach(song => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div style="position: relative; display: inline-block;">
                    <img src="${song.thumbnail}" class="thumb-img" onclick="playSong('${song.videoId}')">
                    <i class="fas fa-play-circle fa-2x text-white play-overlay"></i>
                </div>
            </td>
            <td>${song.title}</td>
            <td><span class="badge bg-info">${song.rating}</span></td>
            <td><a href="${song.url}" target="_blank" class="text-secondary"><i class="fas fa-external-link-alt"></i></a></td>
            <td class="text-end">
                <button class="btn btn-sm btn-warning" onclick="editSong(${song.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteSong(${song.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        list.appendChild(row);
    });
}

// --- Render: Cards View ---
function renderCardsView(data) {
    cardsContainer.innerHTML = '';
    data.forEach(song => {
        const col = document.createElement('div');
        col.className = 'col-md-4 col-lg-3';
        col.innerHTML = `
            <div class="card border-secondary h-100">
                <div class="position-relative" onclick="playSong('${song.videoId}')">
                    <img src="${song.thumbnail}" class="card-img-top" alt="${song.title}">
                    <div class="position-absolute top-50 start-50 translate-middle">
                         <i class="fas fa-play-circle fa-3x text-white" style="opacity: 0.8; cursor: pointer;"></i>
                    </div>
                </div>
                <div class="card-body">
                    <h5 class="card-title text-truncate">${song.title}</h5>
                    <div class="d-flex justify-content-between align-items-center mt-3">
                         <span class="badge bg-warning text-dark">Rating: ${song.rating}</span>
                         <div>
                            <button class="btn btn-sm btn-outline-warning" onclick="editSong(${song.id})"><i class="fas fa-edit"></i></button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteSong(${song.id})"><i class="fas fa-trash"></i></button>
                         </div>
                    </div>
                </div>
            </div>
        `;
        cardsContainer.appendChild(col);
    });
}

// --- Delete ---
function deleteSong(id) {
    if (confirm('Are you sure?')) {
        songs = songs.filter(song => song.id !== id);
        saveAndRender();
    }
}

// --- Edit ---
function editSong(id) {
    const songToEdit = songs.find(song => song.id === id);
    if (songToEdit) {
        document.getElementById('title').value = songToEdit.title;
        document.getElementById('url').value = songToEdit.url;
        document.getElementById('rating').value = songToEdit.rating;
        document.getElementById('songId').value = songToEdit.id;

        submitBtn.innerHTML = '<i class="fas fa-save"></i> Update';
        submitBtn.classList.replace('btn-success', 'btn-warning');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// --- Play Video (Modal) ---
function playSong(videoId) {
    const modalElement = document.getElementById('videoModal');
    const iframe = document.getElementById('videoFrame');

    // Auto-play enabled
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;

    const modal = new bootstrap.Modal(modalElement);
    modal.show();
}