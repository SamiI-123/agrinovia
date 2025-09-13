/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI } from "@google/genai";
import { getWeatherData, handleImageDownload, getAnalysisFromGemini } from './services.ts';
import { renderCooperativeDashboard, renderAnalysisReport, clearDashboardState } from './components.ts';


// --- DOM Element Selection ---
// Auth Elements
const authContainer = document.getElementById('auth-container') as HTMLDivElement;
const registerForm = document.getElementById('register-form') as HTMLFormElement;
const nameInput = document.getElementById('name-input') as HTMLInputElement;
const roleSelect = document.getElementById('role-select') as HTMLSelectElement;


// Main App Elements
const mainContent = document.getElementById('main-content') as HTMLElement;
const cooperativeDashboard = document.getElementById('cooperative-dashboard') as HTMLElement;
const dataCollectionGallery = document.getElementById('data-collection-gallery') as HTMLDivElement;
const userInfo = document.getElementById('user-info') as HTMLDivElement;
const userName = document.getElementById('user-name') as HTMLSpanElement;
const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement;

const videoContainer = document.getElementById('video-container') as HTMLDivElement;
const videoElement = document.getElementById('video-element') as HTMLVideoElement;
const previewContainer = document.getElementById('preview-container') as HTMLDivElement;
const imagePreview = document.getElementById('image-preview') as HTMLImageElement;
const videoPreview = document.getElementById('video-preview') as HTMLVideoElement;


const fileInput = document.getElementById('file-input') as HTMLInputElement;
const cameraBtn = document.getElementById('camera-btn') as HTMLButtonElement;
const captureBtn = document.getElementById('capture-btn') as HTMLButtonElement;
const clearBtn = document.getElementById('clear-btn') as HTMLButtonElement;
const backBtn = document.getElementById('back-btn') as HTMLButtonElement;
const diagnoseBtn = document.getElementById('diagnose-btn') as HTMLButtonElement;
const inputOptions = document.getElementById('input-options') as HTMLDivElement;
const locationInput = document.getElementById('location-input') as HTMLInputElement;

const loader = document.getElementById('loader') as HTMLDivElement;
const resultsContent = document.getElementById('results-content') as HTMLDivElement;
const errorMessage = document.getElementById('error-message') as HTMLDivElement;

let currentMediaBase64: string | null = null;
let currentMimeType: string | null = null;
let stream: MediaStream | null = null;

// --- State Management ---
function showElement(el: HTMLElement, show: boolean, displayType: string = 'block') {
  el.style.display = show ? displayType : 'none';
}

function updateAnalyzeButtonState() {
    const hasMedia = !!currentMediaBase64;
    const hasLocation = locationInput.value.trim() !== '';
    diagnoseBtn.disabled = !(hasMedia && hasLocation);
}

// --- API Initialization ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });


// --- UI Logic & Event Handlers ---

/**
 * Shows an error message to the user.
 * @param message The message to display.
 */
function showError(message: string) {
  errorMessage.textContent = message;
  showElement(errorMessage, true);
}

/**
 * Stops the camera and returns to the initial input options view.
 */
function handleCameraBack() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  showElement(videoContainer, false);
  showElement(inputOptions, true, 'flex');
}

/**
 * Resets the UI to its initial state.
 */
function clearPreview() {
  currentMediaBase64 = null;
  currentMimeType = null;
  imagePreview.src = '#';
  videoPreview.src = '';
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  showElement(previewContainer, false);
  showElement(videoPreview, false);
  showElement(imagePreview, false);
  showElement(videoContainer, false);
  showElement(inputOptions, true, 'flex');
  showElement(resultsContent, false);
  showElement(errorMessage, false);
  fileInput.value = '';
  updateAnalyzeButtonState();
}

/**
 * Handles file input change event.
 * @param event The change event.
 */
function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        currentMediaBase64 = reader.result.split(',')[1];
        currentMimeType = file.type;

        if (file.type.startsWith('image/')) {
            imagePreview.src = reader.result;
            showElement(imagePreview, true);
            showElement(videoPreview, false);
        } else if (file.type.startsWith('video/')) {
            videoPreview.src = reader.result;
            showElement(videoPreview, true);
            showElement(imagePreview, false);
        }

        showElement(previewContainer, true);
        showElement(inputOptions, false);
        showElement(videoContainer, false);
        updateAnalyzeButtonState();
      }
    };
    reader.readAsDataURL(file);
  }
}

/**
 * Starts the device camera.
 */
async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    videoElement.srcObject = stream;
    showElement(videoContainer, true);
    showElement(inputOptions, false);
  } catch (err) {
    console.error("Error accessing camera: ", err);
    showError('Could not access the camera. Please check permissions.');
  }
}

/**
 * Captures an image from the camera stream.
 */
function captureImage() {
  if (!stream) return;
  const canvas = document.createElement('canvas');
  canvas.width = videoElement.videoWidth;
  canvas.height = videoElement.videoHeight;
  const context = canvas.getContext('2d');
  if (context) {
    context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    currentMediaBase64 = dataUrl.split(',')[1];
    currentMimeType = 'image/jpeg';
    imagePreview.src = dataUrl;
    
    // Stop camera and show preview
    stream.getTracks().forEach(track => track.stop());
    stream = null;
    showElement(videoContainer, false);
    showElement(previewContainer, true);
    showElement(imagePreview, true);
    showElement(videoPreview, false);
    updateAnalyzeButtonState();
  }
}

/**
 * Handles the diagnosis request.
 */
async function handleDiagnose() {
  if (!currentMediaBase64 || !locationInput.value || !currentMimeType) {
    return;
  }

  showElement(loader, true);
  showElement(resultsContent, false);
  showElement(errorMessage, false);
  diagnoseBtn.disabled = true;

  try {
    const location = locationInput.value;
    const weatherData = await getWeatherData(location);
    
    const isVideo = currentMimeType.startsWith('video/');
    const mediaTypeForPrompt = isVideo ? 'drone video' : 'drone image';
    const analysisSubject = isVideo ? 'The video shows a flyover of the crops. Analyze the entire video to identify variations, problem areas, or signs of distress visible over the area.' : 'Based on the image and the provided weather conditions, generate a detailed field health report.';

    const prompt = `You are an expert agricultural AI. Analyze the attached ${mediaTypeForPrompt} of a farm field.
    
    ${analysisSubject}
    
    Location: ${location}
    Weather: ${weatherData}
    
    Your report should be structured in HTML format with the following sections:
    
    1.  **Overall Health Assessment:** A summary of the field's condition (e.g., Healthy, Moderate Stress, High Concern) and the dominant crop type.
    2.  **Problem Areas Identified:** A list of specific issues detected (e.g., "Nitrogen Deficiency," "Fungal Infection," "Pest Infestation," "Drought Stress"). For each problem, specify the severity (Low, Medium, High).
    3.  **Actionable Recommendations:** A clear, bulleted list of actions the farmer should take to address the identified problems.
    
    Use specific HTML classes for styling:
    - Main title: <h2 class="result-title">
    - Section titles: <h3>
    - Badges for overall status: <span class="status-badge status-healthy/status-moderate-stress/status-high-concern">
    - A grid for problem areas: <div class="problem-areas-grid">
    - Individual problem cards: <div class="problem-card">
    - Severity badges: <span class="severity-badge severity-low/severity-medium/severity-high">
    - Recommendations list: <ul class="recommendations-list">
    
    Example for a problem card:
    <div class="problem-card">
      <h4>Nitrogen Deficiency</h4>
      <p>Severity: <span class="severity-badge severity-medium">Medium</span></p>
    </div>
    
    Start the entire response with a <div class="report-header"> containing the title and meta info.`;
    
    const result = await getAnalysisFromGemini(ai, currentMediaBase64, currentMimeType, prompt);

    renderAnalysisReport(resultsContent, result.text);
    showElement(resultsContent, true);

  } catch (error) {
    console.error("Error during diagnosis: ", error);
    showError('An error occurred during analysis. Please try again.');
  } finally {
    showElement(loader, false);
    diagnoseBtn.disabled = false;
  }
}


// --- Authentication ---
function handleAuth() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (user && user.name && user.role) {
        userName.textContent = `Welcome, ${user.name}!`;
        showElement(userInfo, true, 'flex');
        showElement(authContainer, false);

        if (user.role === 'cooperative') {
            showElement(cooperativeDashboard, true);
            showElement(mainContent, false);
            // Render dashboard using component, passing the service function
            renderCooperativeDashboard(dataCollectionGallery, (url, filename) => handleImageDownload(url, filename, showError));
        } else {
            showElement(mainContent, true);
            showElement(cooperativeDashboard, false);
        }
    } else {
        showElement(authContainer, true);
        showElement(mainContent, false);
        showElement(cooperativeDashboard, false);
        showElement(userInfo, false);
    }
}

function handleRegister(event: Event) {
    event.preventDefault();
    const name = nameInput.value.trim();
    const role = roleSelect.value;
    if (name && role) {
        const user = { name, role };
        localStorage.setItem('user', JSON.stringify(user));
        handleAuth();
    }
}

function handleLogout() {
    localStorage.removeItem('user');
    clearDashboardState();
    handleAuth();
    clearPreview();
}

// --- App Initialization ---
function init() {
  // Event Listeners
  registerForm.addEventListener('submit', handleRegister);
  logoutBtn.addEventListener('click', handleLogout);
  fileInput.addEventListener('change', handleFileSelect);
  cameraBtn.addEventListener('click', startCamera);
  captureBtn.addEventListener('click', captureImage);
  clearBtn.addEventListener('click', clearPreview);
  backBtn.addEventListener('click', handleCameraBack);
  diagnoseBtn.addEventListener('click', handleDiagnose);
  locationInput.addEventListener('input', updateAnalyzeButtonState);


  // Initial state
  handleAuth();
  updateAnalyzeButtonState();
}

// Run app
init();