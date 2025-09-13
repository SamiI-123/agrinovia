/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Tell TypeScript that the Leaflet 'L' object exists globally.
declare const L: any;

// --- Type Definitions ---
type GalleryItemData = {
    farmId: string;
    date: string;
    status: string;
    imageUrl: string;
};

type DiseaseHotspot = {
    lat: number;
    lng: number;
    severity: 'Moderate Stress' | 'High Concern';
    type: string;
};

let mapInstance: any = null;

/**
 * Renders an interactive disease outbreak map.
 */
function renderDiseaseMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer || mapInstance) {
        // If the container doesn't exist or map is already initialized, do nothing.
        return;
    }
    
    // Mock data for disease hotspots
    const mockHotspots: DiseaseHotspot[] = [
        { lat: 41.8781, lng: -87.6298, severity: 'High Concern', type: 'Fungal Infection' },
        { lat: 39.7392, lng: -104.9903, severity: 'Moderate Stress', type: 'Drought Stress' },
        { lat: 34.0522, lng: -118.2437, severity: 'High Concern', type: 'Pest Infestation' },
        { lat: 40.7128, lng: -74.0060, severity: 'Moderate Stress', type: 'Nitrogen Deficiency' },
        { lat: 45.5152, lng: -122.6784, severity: 'Moderate Stress', type: 'Drought Stress' },
    ];

    // Initialize map, centered on the US
    mapInstance = L.map('map').setView([39.8283, -98.5795], 4);

    // Add base tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapInstance);
    
    // Add markers for each hotspot
    mockHotspots.forEach(spot => {
        const color = spot.severity === 'High Concern' ? '#d32f2f' : '#ff9800';
        L.circleMarker([spot.lat, spot.lng], {
            radius: 10,
            color: color,
            fillColor: color,
            fillOpacity: 0.7
        }).bindPopup(`<b>${spot.type}</b><br>Severity: ${spot.severity}`).addTo(mapInstance);
    });
}


/**
 * Creates a single gallery item element for the cooperative dashboard.
 * @param item The data for the gallery item.
 * @param downloadHandler The function to call when the download button is clicked.
 * @returns An HTMLElement representing the gallery item.
 */
function createGalleryItem(
    item: GalleryItemData, 
    downloadHandler: (imageUrl: string, filename: string) => void
): HTMLElement {
    const galleryItem = document.createElement('div');
    galleryItem.className = 'gallery-item';

    const img = document.createElement('img');
    img.src = item.imageUrl;
    img.alt = `Drone image from farm ${item.farmId}`;

    const info = document.createElement('div');
    info.className = 'gallery-item-info';
    
    const farmId = document.createElement('p');
    farmId.innerHTML = `<strong>Farm:</strong> ${item.farmId}`;
    
    const date = document.createElement('p');
    date.innerHTML = `<strong>Date:</strong> ${item.date}`;
    
    const status = document.createElement('p');
    status.innerHTML = `<strong>Status:</strong> <span class="status-badge status-${item.status.toLowerCase().replace(' ', '-')}">${item.status}</span>`;

    const downloadBtn = document.createElement('button');
    downloadBtn.textContent = 'Download';
    downloadBtn.className = 'btn btn-secondary btn-small';
    downloadBtn.onclick = () => downloadHandler(item.imageUrl, `farm_${item.farmId}_${item.date}.jpg`);

    info.append(farmId, date, status);
    galleryItem.append(img, info, downloadBtn);
    return galleryItem;
}


/**
 * Renders the entire cooperative dashboard with mock data.
 * @param galleryElement The container element for the gallery.
 * @param downloadHandler The function to handle image downloads.
 */
export function renderCooperativeDashboard(
    galleryElement: HTMLDivElement, 
    downloadHandler: (imageUrl: string, filename: string) => void
) {
    // Mock data for the gallery
    const mockData: GalleryItemData[] = [
        { farmId: 'A101', date: '2024-07-28', status: 'Healthy', imageUrl: 'https://storage.googleapis.com/maker-studio-project-assets-prod/assets_v2/LPE2JW6Q5JPT1/healthy-field.png' },
        { farmId: 'B205', date: '2024-07-28', status: 'Moderate Stress', imageUrl: 'https://storage.googleapis.com/maker-studio-project-assets-prod/assets_v2/LPE2JW6Q5JPT1/stressed-field.png' },
        { farmId: 'C310', date: '2024-07-27', status: 'High Concern', imageUrl: 'https://storage.googleapis.com/maker-studio-project-assets-prod/assets_v2/LPE2JW6Q5JPT1/concern-field.png' },
        { farmId: 'D415', date: '2024-07-27', status: 'Healthy', imageUrl: 'https://storage.googleapis.com/maker-studio-project-assets-prod/assets_v2/LPE2JW6Q5JPT1/healthy-field-2.png' },
    ];

    galleryElement.innerHTML = ''; // Clear previous entries

    mockData.forEach(item => {
        const galleryItemEl = createGalleryItem(item, downloadHandler);
        galleryElement.appendChild(galleryItemEl);
    });

    // Render the map
    renderDiseaseMap();
}

/**
 * Renders the AI analysis report into the results container.
 * @param resultsElement The element to display the report in.
 * @param htmlContent The HTML content string generated by the AI.
 */
export function renderAnalysisReport(resultsElement: HTMLDivElement, htmlContent: string) {
    resultsElement.innerHTML = htmlContent;
}


/**
 * Clears dashboard-specific resources, like the map instance.
 */
export function clearDashboardState() {
    if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
    }
}