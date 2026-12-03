const modal = document.getElementById('uploadModal');
const openUpload = document.getElementById('openUpload');
const uploadForm = document.getElementById('uploadForm');
const videoFile = document.getElementById('videoFile');
const fileDrop = document.getElementById('fileDrop');
const searchInput = document.getElementById('searchInput');
const videoGrid = document.getElementById('videoGrid');
const toast = document.getElementById('toast');
const mediaViewer = document.getElementById('mediaViewer');
const mediaViewerContent = document.getElementById('mediaViewerContent');

let liveQueueIndex = 0;
let db;

const dbReady = new Promise((resolve, reject) => {
    const request = indexedDB.open('FolklorNetStorage', 1);
    request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('media')) database.createObjectStore('media', { keyPath: 'id', autoIncrement: true });
        if (!database.objectStoreNames.contains('photos')) database.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = () => {
        db = request.result;
        resolve(db);
    };
    request.onerror = () => reject(request.error);
});

function saveMedia(media) {
    dbReady.then((database) => {
        const transaction = database.transaction('media', 'readwrite');
        transaction.objectStore('media').add(media);
    });
}

function savePhoto(photo) {
    dbReady.then((database) => {
        const transaction = database.transaction('photos', 'readwrite');
        transaction.objectStore('photos').add(photo);
    });
}

function readStore(storeName) {
    return dbReady.then((database) => new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, 'readonly');
        const request = transaction.objectStore(storeName).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    }));
}

function openModal() {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2800);
}

openUpload.addEventListener('click', openModal);
document.querySelectorAll('[data-close-modal]').forEach((element) => element.addEventListener('click', closeModal));

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
});

videoFile.addEventListener('change', () => {
    if (!videoFile.files.length) return;
    fileDrop.querySelector('strong').textContent = videoFile.files[0].name;
    fileDrop.querySelector('small').textContent = `${(videoFile.files[0].size / 1024 / 1024).toFixed(1)} MB të përzgjedhur`;
});

uploadForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = document.getElementById('videoTitle').value.trim();
    const artist = document.getElementById('videoArtist').value.trim();
    const category = document.getElementById('videoCategory').value;
    const folder = document.getElementById('videoFolderName').value.trim();

    if (!title || !artist || !videoFile.files.length) {
        showToast('Plotëso të gjitha fushat e ngarkimit.');
        return;
    }

    const objectUrl = URL.createObjectURL(videoFile.files[0]);
    const card = document.createElement('article');
    card.className = 'video-card';
    card.dataset.category = category;
    card.dataset.title = title;
    card.dataset.folder = folder;
    const isAudio = videoFile.files[0].type.startsWith('audio/');
    card.innerHTML = `
        <div class="thumbnail">
            ${isAudio ? '<audio src="' + objectUrl + '" preload="metadata"></audio>' : '<video src="' + objectUrl + '" muted preload="metadata"></video>'}
            <button class="play-button" type="button" aria-label="Luaj ${title}">▶</button>
            <span class="duration">${isAudio ? 'AUDIO' : 'E re'}</span>
        </div>
        <div class="video-info">
            <div class="channel-avatar">A</div>
            <div><h3></h3><p></p></div>
            <button class="save-button" type="button" aria-label="Ruaj videon">♡</button>
        </div>`;
    card.querySelector('h3').textContent = title;
    card.querySelector('p').textContent = `${artist} · Sapo u ngarkua`;
    const insertedMedia = card.querySelector('video, audio');
    if (insertedMedia) insertedMedia.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    videoGrid.prepend(card);

    saveMedia({
        title,
        artist,
        category,
        folder,
        blob: videoFile.files[0],
        isAudio
    });

    uploadForm.reset();
    refreshVideoFolders();
    fileDrop.querySelector('strong').textContent = 'Zgjidh një këngë ose video';
    fileDrop.querySelector('small').textContent = 'MP4, MOV, WebM, MP3 ose WAV · Maksimumi 250 MB';
    closeModal();
    showToast('Videoja u publikua.');
});

searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();

    document.querySelectorAll('.video-card').forEach((card) => {
        const searchable = [card.dataset.title, card.dataset.category, card.dataset.folder, card.textContent].join(' ').toLowerCase();
        card.style.display = !query || searchable.includes(query) ? '' : 'none';
    });

    document.querySelectorAll('.album-card, .gallery-item').forEach((item) => {
        item.style.display = !query || item.textContent.toLowerCase().includes(query) ? '' : 'none';
    });

    document.querySelectorAll('[data-video-folder], [data-evening-folder]').forEach((item) => {
        item.style.display = !query || item.textContent.toLowerCase().includes(query) ? '' : 'none';
    });

    if (!query) {
        renderEveningGallery(document.querySelector('[data-evening-folder].active')?.dataset.eveningFolder || 'all');
    }
});

function startFolklorLive() {
    const liveYouTube = document.getElementById('liveYouTube');
    if (liveYouTube) {
        liveYouTube.src = 'https://www.youtube-nocookie.com/embed/n21_IyF5AqY?autoplay=1&loop=1&playlist=n21_IyF5AqY&rel=0';
    }
}

function openFolderView(filter) {
    const eveningSection = document.getElementById('eveningSection');
    const mediaSection = document.getElementById('mediaSection');

    if (filter === 'folklor-live') {
        const livePlayer = document.getElementById('livePlayer');
        livePlayer.hidden = false;
        mediaSection.hidden = true;
        eveningSection.hidden = true;
        startFolklorLive();
        livePlayer.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    if (filter === 'festival') {
        eveningSection.hidden = false;
        mediaSection.hidden = true;
        document.getElementById('eveningGalleryTitle').textContent = 'Festivali Folklorik i Kërçovës';
        renderEveningGallery('all');
        eveningSection.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    mediaSection.hidden = false;
    eveningSection.hidden = true;
    document.querySelectorAll('.video-card').forEach((card) => {
        card.style.display = filter === 'all' || card.dataset.category?.includes(filter) ? '' : 'none';
    });
    mediaSection.scrollIntoView({ behavior: 'smooth' });
}

document.querySelectorAll('[data-open-folder]').forEach((button) => {
    button.addEventListener('click', () => openFolderView(button.dataset.openFolder));
});

document.querySelector('[data-open-evenings]')?.addEventListener('click', () => {
    document.getElementById('eveningSection').hidden = false;
    document.getElementById('mediaSection').hidden = true;
    document.getElementById('eveningGalleryTitle').textContent = 'Të gjitha albumet';
    renderEveningGallery('all');
    document.getElementById('eveningSection').scrollIntoView({ behavior: 'smooth' });
});

document.querySelectorAll('.nav-item[data-filter]').forEach((item) => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach((nav) => nav.classList.remove('active'));
        item.classList.add('active');
        openFolderView(item.dataset.filter);
    });
});

videoGrid.addEventListener('click', (event) => {
    const saveButton = event.target.closest('.save-button');
    if (saveButton) {
        saveButton.classList.toggle('saved');
        saveButton.textContent = saveButton.classList.contains('saved') ? '♥' : '♡';
        showToast(saveButton.classList.contains('saved') ? 'Videoja u ruajt.' : 'Videoja u hoq nga të ruajturat.');
        return;
    }

    const playButton = event.target.closest('.play-button');
    if (playButton) {
        const card = playButton.closest('.video-card');
        const media = card.querySelector('video, audio');
        if (media) {
            openMediaViewer(media, card.dataset.title);
            if (media.paused) {
                media.play();
                playButton.textContent = '❚❚';
                media.controls = true;
            } else {
                media.pause();
                playButton.textContent = '▶';
            }
        } else {
            showToast(`Po luhet: ${card.dataset.title}`);
        }
    }

    const mediaElement = event.target.closest('video, audio, img');
    if (mediaElement) {
        const cardForMedia = mediaElement.closest('.video-card');
        const title = mediaElement.tagName === 'IMG' ? mediaElement.alt : cardForMedia?.dataset.title;
        openMediaViewer(mediaElement, title || 'Media');
    }
});

document.getElementById('watchFeatured')?.addEventListener('click', () => {
    document.querySelector('.content-section').scrollIntoView({ behavior: 'smooth' });
    showToast('Po hapet përmbledhja e veçantë');
});

document.getElementById('viewAll')?.addEventListener('click', () => {
    document.querySelectorAll('.video-card').forEach((card) => card.style.display = '');
    showToast('Duke shfaqur të gjitha videot');
});

const eveningModal = document.getElementById('eveningModal');
const eveningGallery = document.getElementById('eveningGallery');
const eveningFolderList = document.getElementById('eveningFolderList');
const eveningFolderSelect = document.getElementById('eveningFolderSelect');
const eveningFiles = document.getElementById('eveningFiles');
let eveningFolders = JSON.parse(localStorage.getItem('folklor-evening-folders') || '[]');
let eveningPhotos = JSON.parse(localStorage.getItem('folklor-evening-photos') || '[]');

function openEveningModal() {
    eveningModal.classList.add('open');
    refreshEveningFolders();
}

function closeEveningModal() {
    eveningModal.classList.remove('open');
}

function refreshEveningFolders() {
    eveningFolderList.querySelectorAll('[data-evening-folder]:not([data-evening-folder="all"])').forEach((item) => item.remove());
    eveningFolderSelect.innerHTML = '';

    if (!eveningFolders.length) {
        eveningFolderSelect.innerHTML = '<option value="">Së pari krijo një nëndosje</option>';
    } else {
        eveningFolders.forEach((folder) => {
            const button = document.createElement('button');
            button.className = 'nav-item';
            button.dataset.eveningFolder = folder;
            button.textContent = folder;
            eveningFolderList.appendChild(button);

            const option = document.createElement('option');
            option.value = folder;
            option.textContent = folder;
            eveningFolderSelect.appendChild(option);
        });
    }
}

function renderEveningGallery(folder = 'all') {
    const photos = folder === 'all' ? eveningPhotos : eveningPhotos.filter((photo) => photo.folder === folder);
    eveningGallery.innerHTML = '';

    if (folder === 'all') {
        if (!eveningFolders.length) {
            eveningGallery.innerHTML = '<div class="empty-gallery"><span class="empty-gallery-icon">▧</span><h3>Nuk ka ende nëndosje</h3><p>Krijo një album nga butoni "Menaxho galerinë".</p></div>';
            return;
        }

        eveningFolders.forEach((folderName) => {
            const albumPhotos = eveningPhotos.filter((photo) => photo.folder === folderName);
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'album-card';
            card.dataset.album = folderName;
            const cover = albumPhotos[0]?.blob ? URL.createObjectURL(albumPhotos[0].blob) : '';
            card.innerHTML = `
                <span class="album-cover">${cover ? '<img alt="" src="' + cover + '">' : '<span class="album-placeholder">▧</span>'}</span>
                <span class="album-details"><strong></strong><small></small></span>`;
            card.querySelector('strong').textContent = folderName;
            card.querySelector('small').textContent = `${albumPhotos.length} ${albumPhotos.length === 1 ? 'foto' : 'foto'} `;
            card.addEventListener('click', () => {
                eveningFolderList.querySelectorAll('[data-evening-folder]').forEach((item) => item.classList.remove('active'));
                const matchingButton = [...eveningFolderList.querySelectorAll('[data-evening-folder]')].find((item) => item.dataset.eveningFolder === folderName);
                matchingButton?.classList.add('active');
                document.getElementById('eveningGalleryTitle').textContent = folderName;
                renderEveningGallery(folderName);
            });
            eveningGallery.appendChild(card);
        });
        return;
    }

    if (!photos.length) {
        eveningGallery.innerHTML = '<div class="empty-gallery"><span class="empty-gallery-icon">▧</span><h3>Galeria është bosh</h3><p>Ngarko fotot e mbrëmjes për këtë album.</p></div>';
        return;
    }

    photos.forEach((photo) => {
        const item = document.createElement('figure');
        item.className = 'gallery-item';
        item.innerHTML = '<img><figcaption></figcaption>';
        item.querySelector('img').src = photo.blob ? URL.createObjectURL(photo.blob) : photo.url;
        item.querySelector('img').alt = photo.name;
        item.querySelector('figcaption').textContent = `${photo.folder} · ${photo.name}`;
        item.querySelector('img').addEventListener('click', (event) => {
            viewerImages = [...eveningGallery.querySelectorAll('.gallery-item img')].map((element) => ({ element, name: element.alt }));
            viewerIndex = viewerImages.findIndex((entry) => entry.element === event.currentTarget);
            openMediaViewer(event.currentTarget, photo.name);
            updateViewerArrows();
        });
        eveningGallery.appendChild(item);
    });
}

refreshEveningFolders();
renderEveningGallery();

document.getElementById('openEveningManager')?.addEventListener('click', openEveningModal);
document.getElementById('openEveningManagerTop')?.addEventListener('click', openEveningModal);
document.querySelectorAll('[data-close-evening]').forEach((item) => item.addEventListener('click', closeEveningModal));

document.getElementById('createEveningFolder')?.addEventListener('click', () => {
    const name = document.getElementById('newEveningFolder').value.trim();
    if (!name) {
        showToast('Shkruaj emrin e albumit.');
        return;
    }
    if (!eveningFolders.includes(name)) eveningFolders.push(name);
    localStorage.setItem('folklor-evening-folders', JSON.stringify(eveningFolders));
    document.getElementById('newEveningFolder').value = '';
    refreshEveningFolders();
    showToast('Nëndosja u krijua.');
});

document.getElementById('uploadEveningFiles')?.addEventListener('click', () => {
    const folder = eveningFolderSelect.value;
    if (!folder) {
        showToast('Krijo dhe zgjidh një album.');
        return;
    }
    if (!eveningFiles.files.length) {
        showToast('Zgjidh të paktën një fotografi.');
        return;
    }

    [...eveningFiles.files].forEach((file) => {
        const photo = { folder, name: file.name, blob: file };
        eveningPhotos.unshift(photo);
        savePhoto(photo);
    });
    renderEveningGallery(folder);
    eveningFiles.value = '';
    closeEveningModal();
    showToast('Fotot u shtuan në galeri.');
});

eveningFolderList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-evening-folder]');
    if (!button) return;
    eveningFolderList.querySelectorAll('[data-evening-folder]').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    document.getElementById('eveningGalleryTitle').textContent = button.dataset.eveningFolder === 'all' ? 'Të gjitha albumet' : button.dataset.eveningFolder;
    renderEveningGallery(button.dataset.eveningFolder);
});

const videoFolderList = document.getElementById('videoFolderList');
videoFolderList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-video-folder]');
    if (!button) return;
    videoFolderList.querySelectorAll('[data-video-folder]').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    const folder = button.dataset.videoFolder;
    document.querySelectorAll('.video-card').forEach((card) => {
        card.style.display = folder === 'all' || card.dataset.folder === folder ? '' : 'none';
    });
});

function createStoredMediaCard(media) {
    const objectUrl = URL.createObjectURL(media.blob);
    const card = document.createElement('article');
    card.className = 'video-card';
    card.dataset.category = media.category;
    card.dataset.title = media.title;
    card.dataset.folder = media.folder || '';
    card.innerHTML = `
        <div class="thumbnail">
            ${media.isAudio ? '<audio src="' + objectUrl + '" preload="metadata"></audio>' : '<video src="' + objectUrl + '" muted preload="metadata"></video>'}
            <button class="play-button" type="button" aria-label="Luaj ${media.title}">▶</button>
            <span class="duration">${media.isAudio ? 'AUDIO' : 'VIDEO'}</span>
        </div>
        <div class="video-info">
            <div class="channel-avatar">A</div>
            <div><h3></h3><p></p></div>
            <button class="save-button" type="button" aria-label="Ruaj videon">♡</button>
        </div>`;
    card.querySelector('h3').textContent = media.title;
    card.querySelector('p').textContent = media.folder ? `${media.artist} · ${media.folder}` : `${media.artist}`;
    const insertedMedia = card.querySelector('video, audio');
    if (insertedMedia) insertedMedia.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    videoGrid.prepend(card);
}

let videoFolders = [];
function refreshVideoFolders() {
    readStore('media').then((items) => {
        videoFolders = [...new Set(items.map((item) => item.folder).filter(Boolean))];
        const list = document.getElementById('videoFolderList');
        if (!list) return;
        list.querySelectorAll('[data-video-folder]:not([data-video-folder="all"])').forEach((item) => item.remove());
        videoFolders.forEach((folder) => {
            const button = document.createElement('button');
            button.className = 'nav-item';
            button.dataset.videoFolder = folder;
            button.textContent = folder;
            list.appendChild(button);
        });
    });
}

readStore('media').then((items) => {
    items.reverse().forEach(createStoredMediaCard);
    refreshVideoFolders();
});

readStore('photos').then((photos) => {
    if (photos.length) {
        eveningPhotos = photos.reverse().map((photo) => ({ folder: photo.folder, name: photo.name, blob: photo.blob }));
        renderEveningGallery();
    }
});

refreshEveningFolders();
renderEveningGallery();

let viewerImages = [];
let viewerIndex = 0;

function showViewerImage(index) {
    if (!viewerImages.length) return;
    viewerIndex = (index + viewerImages.length) % viewerImages.length;
    const image = viewerImages[viewerIndex];
    openMediaViewer(image.element, image.name);
}

function openMediaViewer(element, title = '') {
    if (!mediaViewer || !mediaViewerContent) return;
    mediaViewerContent.innerHTML = '';

    if (element.tagName === 'IMG') {
        const image = document.createElement('img');
        image.src = element.src;
        image.alt = title || element.alt || '';
        mediaViewerContent.appendChild(image);
    } else {
        const media = document.createElement(element.tagName.toLowerCase());
        media.src = element.src;
        media.controls = true;
        media.autoplay = true;
        mediaViewerContent.appendChild(media);
    }

    mediaViewer.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeMediaViewer() {
    if (!mediaViewer) return;
    mediaViewer.classList.remove('open');
    mediaViewerContent.innerHTML = '';
    document.body.style.overflow = '';
}

document.querySelectorAll('[data-close-viewer]').forEach((element) => element.addEventListener('click', closeMediaViewer));

function updateViewerArrows() {
    const previous = document.getElementById('viewerPrevious');
    const next = document.getElementById('viewerNext');
    if (previous) previous.disabled = viewerImages.length < 2;
    if (next) next.disabled = viewerImages.length < 2;
}

function navigateViewer(direction) {
    if (mediaViewer?.classList.contains('open') && viewerImages.length > 1) {
        showViewerImage(viewerIndex + direction);
    }
}

document.getElementById('viewerPrevious')?.addEventListener('click', () => navigateViewer(-1));
document.getElementById('viewerNext')?.addEventListener('click', () => navigateViewer(1));

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMediaViewer();
    if (event.key === 'ArrowLeft') navigateViewer(-1);
    if (event.key === 'ArrowRight') navigateViewer(1);
});
