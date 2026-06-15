// ====== DOM Elements ======
const searchForm = document.querySelector('.search-form');
const inputFields = document.querySelectorAll('.input-field');
const resultsContainer = document.getElementById('results-container');
const roomModal = document.getElementById('room-modal');
const modalClose = document.querySelector('.modal-close');
const lightboxModal = document.getElementById('lightbox-modal');
const lightboxClose = document.querySelector('.lightbox-close');

// ====== Global Variables ======
let allRooms = [];
let currentRoom = null;
let currentImageIndex = 0;
let lightboxImages = [];

// ====== Event Listeners ======
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded - Website initialized');
    initializeApp();
});

// ====== Initialize App ======
function initializeApp() {
    loadRoomsData();
    setupSearchForm();
    setupNavigation();
    setupModal();
}

// ====== Load Rooms Data ======
function loadRoomsData() {
    fetch('js/data.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Không thể tải dữ liệu');
            }
            return response.json();
        })
        .then(data => {
            allRooms = data.rooms || [];
            console.log('Đã tải', allRooms.length, 'phòng trọ');
            displayAllRooms();
        })
        .catch(error => {
            console.error('Lỗi khi tải dữ liệu:', error);
            resultsContainer.innerHTML = '<div class="no-results">Không thể tải dữ liệu phòng trọ</div>';
        });
}

// ====== Display All Rooms ======
function displayAllRooms() {
    resultsContainer.innerHTML = '<div class="no-results">Nhập thông tin để tìm kiếm phòng trọ</div>';
}

// ====== Search Form Handler ======
function setupSearchForm() {
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleSearch();
        });
    }
}

// Hàm helper: Chuyển đổi chuỗi tiếng Việt có dấu thành không dấu
function removeVietnameseTones(str) {
    if (!str) return '';
    return str
        .normalize('NFD') // Tách các ký tự có dấu thành ký tự gốc và dấu (vd: 'ệ' -> 'e' + '̣' + '^')
        .replace(/[\u0300-\u036f]/g, '') // Loại bỏ các ký tự dấu kết hợp
        .replace(/đ/g, 'd') // Xử lý riêng chữ đ thường
        .replace(/Đ/g, 'D'); // Xử lý riêng chữ Đ hoa
}

function handleSearch() {
    const addressInput = document.querySelector('input[placeholder="Nhập địa chỉ..."]');
    const priceInput = document.querySelector('input[placeholder="Giá tối đa (VNĐ)"]');
    
    // Lấy giá trị gốc từ input
    const rawAddress = addressInput.value.trim();
    
    // Chuyển đổi từ khóa tìm kiếm sang không dấu và in thường
    const searchAddress = removeVietnameseTones(rawAddress).toLowerCase();
    
    const maxPrice = priceInput.value ? parseInt(priceInput.value) : null;

    // Nếu cả hai ô để trống thì hiển thị toàn bộ danh sách
    if (!rawAddress && !maxPrice) {
        displaySearchResults(allRooms, '', null);
        return;
    }

    // Lọc danh sách phòng
    const filteredRooms = allRooms.filter(room => {
        // Chuyển đổi địa chỉ của từng phòng trong mảng sang không dấu và in thường
        const roomAddressNormalized = removeVietnameseTones(room.address).toLowerCase();
        
        // So sánh chuỗi đã loại bỏ dấu
        const addressMatch = !searchAddress || roomAddressNormalized.includes(searchAddress);
        const priceMatch = !maxPrice || room.price <= maxPrice;
        
        return addressMatch && priceMatch;
    });

    // Vẫn truyền rawAddress (giữ nguyên dấu nếu người dùng có nhập) để hiển thị UI nếu cần
    displaySearchResults(filteredRooms, rawAddress, maxPrice);
}

// ====== Display Search Results ======
function displaySearchResults(rooms, searchAddress, maxPrice) {
    if (rooms.length === 0) {
        let message = 'Không tìm thấy phòng trọ';
        if (searchAddress) {
            message += ` ở "${searchAddress}"`;
        }
        if (maxPrice) {
            message += ' với giá dưới ' + formatCurrency(maxPrice);
        }
        resultsContainer.innerHTML = `<div class="no-results">${message}</div>`;
        return;
    }

    let html = '';
    rooms.forEach(room => {
        html += createRoomCard(room);
    });

    resultsContainer.innerHTML = html;
    
    // Add event listeners to buttons
    document.querySelectorAll('.btn-contact').forEach(btn => {
        btn.addEventListener('click', function() {
            const phone = this.dataset.phone;
            handleContact(phone);
        });
    });

    document.querySelectorAll('.btn-details').forEach(btn => {
        btn.addEventListener('click', function() {
            const roomId = this.dataset.roomId;
            showRoomDetails(roomId);
        });
    });

    console.log('Tìm thấy', rooms.length, 'phòng trọ');
}

// ====== Create Room Card HTML ======
function createRoomCard(room) {
    const utilitiesHtml = room.utilities
        .slice(0, 3)
        .map(util => `<span class="utility-tag">${util}</span>`)
        .join('');

    return `
        <div class="room-card">
            <img src="${room.image}" alt="${room.name}" class="room-image">
            <div class="room-content">
                <span class="room-type">${room.type}</span>
                <div class="room-name">${room.name}</div>
                <div class="room-price">${formatCurrency(room.price)}/tháng</div>
                <div class="room-address">${room.address}</div>
                <div class="room-info">
                    <span>📐 ${room.area}m²</span>
                    <span>📞 ${room.phone}</span>
                </div>
                <div class="room-utilities">
                    ${utilitiesHtml}
                    ${room.utilities.length > 3 ? `<span class="utility-tag">+${room.utilities.length - 3} khác</span>` : ''}
                </div>
                <div class="room-description">${room.description}</div>
                <div class="room-contact">
                    <button class="btn-contact" data-phone="${room.phone}">📞 Gọi</button>
                    <button class="btn-details" data-room-id="${room.id}">Chi Tiết</button>
                </div>
            </div>
        </div>
    `;
}

// ====== Handle Contact ======
function handleContact(phone) {
    const confirmed = confirm(`Bạn muốn gọi ${phone}?`);
    if (confirmed) {
        window.location.href = `tel:${phone}`;
        console.log('Gọi:', phone);
    }
}

// ====== Handle Message ======
function handleMessage(phone) {
    const message = prompt('Nhập tin nhắn của bạn:');
    if (message && message.trim()) {
        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=${encodedMessage}`, '_blank');
        console.log('Gửi tin nhắn tới:', phone);
    }
}

// ====== Handle Save Room ======
function handleSaveRoom(roomId) {
    let savedRooms = JSON.parse(localStorage.getItem('savedRooms')) || [];
    
    if (savedRooms.includes(roomId)) {
        savedRooms = savedRooms.filter(id => id !== roomId);
        alert('Đã xóa khỏi danh sách yêu thích');
    } else {
        savedRooms.push(roomId);
        alert('Đã lưu phòng vào danh sách yêu thích');
    }
    
    localStorage.setItem('savedRooms', JSON.stringify(savedRooms));
    console.log('Phòng yêu thích:', savedRooms);
}

// ====== Show Room Details ======
function showRoomDetails(roomId) {
    const room = allRooms.find(r => r.id == roomId);
    if (!room) return;

    currentRoom = room;
    currentImageIndex = 0;

    // Set image gallery
    const images = room.images || [room.image];
    lightboxImages = images; // Set for lightbox
    displayGalleryImage(0, images);

    // Create thumbnails
    const thumbnailsContainer = document.getElementById('gallery-thumbnails');
    thumbnailsContainer.innerHTML = '';
    images.forEach((img, index) => {
        const thumbnail = document.createElement('img');
        thumbnail.src = img;
        thumbnail.alt = `Hình ${index + 1}`;
        thumbnail.className = 'thumbnail' + (index === 0 ? ' active' : '');
        thumbnail.addEventListener('click', () => {
            displayGalleryImage(index, images);
        });
        thumbnailsContainer.appendChild(thumbnail);
    });

    // Update total images count
    document.getElementById('total-images').textContent = images.length;
    document.getElementById('lightbox-total').textContent = images.length;

    // Set basic info
    document.getElementById('detail-type').textContent = room.type;
    document.getElementById('detail-name').textContent = room.name;
    document.getElementById('detail-price').textContent = formatCurrency(room.price) + '/tháng';
    document.getElementById('detail-address').textContent = room.address;

    // Set info grid
    document.getElementById('detail-area').textContent = room.area + ' m²';
    document.getElementById('detail-type-info').textContent = room.type;

    // Set utilities
    const utilitiesHtml = room.utilities
        .map(util => `<div class="utility-item">✓ ${util}</div>`)
        .join('');
    document.getElementById('detail-utilities').innerHTML = utilitiesHtml;

    // Set description
    document.getElementById('detail-description').textContent = room.description;

    // Set contact
    document.getElementById('detail-phone').value = room.phone;

    // Show modal
    openModal();
}

// ====== Gallery Functions ======
function displayGalleryImage(index, images) {
    if (!images || images.length === 0) return;

    // Ensure index is within bounds
    if (index < 0) index = images.length - 1;
    if (index >= images.length) index = 0;

    currentImageIndex = index;

    // Update main image
    document.getElementById('detail-image').src = images[index];
    document.getElementById('current-image').textContent = index + 1;

    // Update active thumbnail
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === index);
    });
}

function navigateGallery(direction) {
    const images = currentRoom.images || [currentRoom.image];
    let newIndex = currentImageIndex + direction;

    if (newIndex < 0) newIndex = images.length - 1;
    if (newIndex >= images.length) newIndex = 0;

    displayGalleryImage(newIndex, images);
}

// ====== Modal Functions ======
function setupModal() {
    // Close button
    if (modalClose) {
        modalClose.addEventListener('click', closeModal);
    }

    // Click outside modal to close
    window.addEventListener('click', function(event) {
        if (event.target === roomModal) {
            closeModal();
        }
    });

    // Gallery navigation buttons
    const galleryPrev = document.getElementById('gallery-prev');
    const galleryNext = document.getElementById('gallery-next');
    
    if (galleryPrev) {
        galleryPrev.addEventListener('click', () => navigateGallery(-1));
    }
    if (galleryNext) {
        galleryNext.addEventListener('click', () => navigateGallery(1));
    }

    // Main image click to open lightbox
    const detailImage = document.getElementById('detail-image');
    if (detailImage) {
        detailImage.addEventListener('click', () => {
            if (lightboxImages.length > 0) {
                openLightbox(currentImageIndex);
            }
        });
    }

    // Thumbnail click also opens lightbox
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('thumbnail')) {
            const index = Array.from(document.querySelectorAll('.thumbnail')).indexOf(e.target);
            if (index >= 0) {
                openLightbox(index);
            }
        }
    });

    // Lightbox navigation buttons
    const lightboxPrev = document.getElementById('lightbox-prev');
    const lightboxNext = document.getElementById('lightbox-next');
    
    if (lightboxPrev) {
        lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    }
    if (lightboxNext) {
        lightboxNext.addEventListener('click', () => navigateLightbox(1));
    }

    // Lightbox close button
    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }

    // Click outside lightbox to close
    window.addEventListener('click', function(event) {
        if (event.target === lightboxModal) {
            closeLightbox();
        }
    });

    // Call button
    const btnCall = document.getElementById('btn-call');
    if (btnCall) {
        btnCall.addEventListener('click', function() {
            if (currentRoom) {
                handleContact(currentRoom.phone);
            }
        });
    }

    // Message button
    const btnMessage = document.getElementById('btn-message');
    if (btnMessage) {
        btnMessage.addEventListener('click', function() {
            if (currentRoom) {
                handleMessage(currentRoom.phone);
            }
        });
    }

    // Save button
    const btnSave = document.getElementById('btn-save');
    if (btnSave) {
        btnSave.addEventListener('click', function() {
            if (currentRoom) {
                handleSaveRoom(currentRoom.id);
            }
        });
    }
}

function openModal() {
    if (roomModal) {
        roomModal.classList.add('show');
        document.body.style.overflow = 'hidden';
        // Add keyboard navigation
        document.addEventListener('keydown', handleGalleryKeyboard);
    }
}

function closeModal() {
    if (roomModal) {
        roomModal.classList.remove('show');
        document.body.style.overflow = 'auto';
        currentRoom = null;
        // Remove keyboard navigation
        document.removeEventListener('keydown', handleGalleryKeyboard);
    }
}

// ====== Keyboard Gallery Navigation ======
function handleGalleryKeyboard(event) {
    if (event.key === 'ArrowLeft') {
        navigateGallery(-1);
    } else if (event.key === 'ArrowRight') {
        navigateGallery(1);
    } else if (event.key === 'Escape') {
        closeModal();
    }
}

// ====== Lightbox Functions ======
function openLightbox(imageIndex) {
    if (!lightboxImages || lightboxImages.length === 0) return;

    currentImageIndex = imageIndex;
    lightboxModal.classList.add('show');
    document.body.style.overflow = 'hidden';

    displayLightboxImage(imageIndex);

    // Add keyboard navigation
    document.addEventListener('keydown', handleLightboxKeyboard);
}

function closeLightbox() {
    if (lightboxModal) {
        lightboxModal.classList.remove('show');
        document.body.style.overflow = 'auto';
        document.removeEventListener('keydown', handleLightboxKeyboard);
    }
}

function navigateLightbox(direction) {
    if (!lightboxImages || lightboxImages.length === 0) return;

    let newIndex = currentImageIndex + direction;

    if (newIndex < 0) newIndex = lightboxImages.length - 1;
    if (newIndex >= lightboxImages.length) newIndex = 0;

    displayLightboxImage(newIndex);
}

function displayLightboxImage(index) {
    if (!lightboxImages || lightboxImages.length === 0) return;

    // Ensure index is within bounds
    if (index < 0) index = lightboxImages.length - 1;
    if (index >= lightboxImages.length) index = 0;

    currentImageIndex = index;

    // Update image
    const lightboxImage = document.getElementById('lightbox-image');
    lightboxImage.src = lightboxImages[index];
    lightboxImage.style.animation = 'none';
    setTimeout(() => {
        lightboxImage.style.animation = 'zoomIn 0.3s';
    }, 10);

    // Update counter
    document.getElementById('lightbox-current').textContent = index + 1;
    document.getElementById('lightbox-total').textContent = lightboxImages.length;
}

function handleLightboxKeyboard(event) {
    if (event.key === 'ArrowLeft') {
        navigateLightbox(-1);
    } else if (event.key === 'ArrowRight') {
        navigateLightbox(1);
    } else if (event.key === 'Escape') {
        closeLightbox();
    }
}

// ====== Smooth Scrolling for Navigation ======
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav a[href^="#"]');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// ====== Utility Functions ======

/**
 * Format currency to VNĐ
 */
function formatCurrency(value) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(value);
}

/**
 * Validate email
 */
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);
    // TODO: Implement visual notification
}

// ====== Export for use in other scripts ======
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatCurrency,
        validateEmail,
        showNotification
    };
}
