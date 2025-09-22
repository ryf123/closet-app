class GeminiPhotoAnalyzer {
    constructor() {
        this.apiKey = '';
        this.selectedFile = null;
        this.selectedFiles = [];
        this.isBatchMode = false;
        this.db = null;
        this.initializeElements();
        this.attachEventListeners();
        this.loadStoredApiKey();
        this.initDatabase();
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.previewSection = document.getElementById('previewSection');
        this.imagePreview = document.getElementById('imagePreview');
        this.removeImageBtn = document.getElementById('removeImage');
        this.promptInput = document.getElementById('promptInput');
        this.apiKeyInput = document.getElementById('apiKeyInput');
        this.analyzeBtn = document.getElementById('analyzeBtn');
        this.resultsSection = document.getElementById('resultsSection');
        this.resultsContent = document.getElementById('resultsContent');
        this.btnText = document.querySelector('.btn-text');
        this.btnLoading = document.querySelector('.btn-loading');
        this.historyBtn = document.getElementById('historyBtn');
        this.historySection = document.getElementById('historySection');
        this.exportBtn = document.getElementById('exportBtn');
        this.selectAllBtn = document.getElementById('selectAllBtn');
        this.deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        this.historyStats = document.getElementById('historyStats');
        this.editModal = document.getElementById('editModal');
        this.closeModal = document.getElementById('closeModal');
        this.saveEdit = document.getElementById('saveEdit');
        this.cancelEdit = document.getElementById('cancelEdit');
        this.editPrompt = document.getElementById('editPrompt');
        this.editResult = document.getElementById('editResult');
        this.editFilename = document.getElementById('editFilename');
        this.currentEditId = null;
        this.singleModeBtn = document.getElementById('singleModeBtn');
        this.batchModeBtn = document.getElementById('batchModeBtn');
        this.uploadTitle = document.getElementById('uploadTitle');
        this.uploadSubtitle = document.getElementById('uploadSubtitle');
        this.batchPreviewSection = document.getElementById('batchPreviewSection');
        this.batchImages = document.getElementById('batchImages');
        this.batchCount = document.getElementById('batchCount');
        this.removeAllImages = document.getElementById('removeAllImages');
        this.batchProgressSection = document.getElementById('batchProgressSection');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.progressCount = document.getElementById('progressCount');
        this.batchResults = document.getElementById('batchResults');
    }

    attachEventListeners() {
        // File upload events
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e.target.files));
        
        // Mode toggle events
        this.singleModeBtn.addEventListener('click', () => this.setMode('single'));
        this.batchModeBtn.addEventListener('click', () => this.setMode('batch'));
        
        // Drag and drop events
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        
        // Remove image
        this.removeImageBtn.addEventListener('click', () => this.removeImage());
        
        // Batch actions
        this.removeAllImages.addEventListener('click', () => this.removeAllImages());
        
        // API key input
        this.apiKeyInput.addEventListener('input', (e) => this.handleApiKeyChange(e));
        
        // Analyze button
        this.analyzeBtn.addEventListener('click', () => this.analyzeImage());
        
        // History and export buttons
        if (this.historyBtn) {
            this.historyBtn.addEventListener('click', () => this.toggleHistory());
        }
        if (this.exportBtn) {
            this.exportBtn.addEventListener('click', () => this.exportData());
        }
        if (this.selectAllBtn) {
            this.selectAllBtn.addEventListener('click', () => this.toggleSelectAll());
        }
        if (this.deleteSelectedBtn) {
            this.deleteSelectedBtn.addEventListener('click', () => this.deleteSelected());
        }
        if (this.clearAllBtn) {
            this.clearAllBtn.addEventListener('click', () => this.clearAllHistory());
        }
        
        // Modal events
        if (this.closeModal) {
            this.closeModal.addEventListener('click', () => this.closeEditModal());
        }
        if (this.cancelEdit) {
            this.cancelEdit.addEventListener('click', () => this.closeEditModal());
        }
        if (this.saveEdit) {
            this.saveEdit.addEventListener('click', () => this.saveEditChanges());
        }
        
        // Close modal when clicking outside
        if (this.editModal) {
            this.editModal.addEventListener('click', (e) => {
                if (e.target === this.editModal) {
                    this.closeEditModal();
                }
            });
        }
        
        // Form validation
        this.promptInput.addEventListener('input', () => this.validateForm());
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.handleFileSelect(files[0]);
        }
    }

    setMode(mode) {
        this.isBatchMode = mode === 'batch';
        
        // Update UI
        this.singleModeBtn.classList.toggle('active', !this.isBatchMode);
        this.batchModeBtn.classList.toggle('active', this.isBatchMode);
        
        // Update file input
        this.fileInput.multiple = this.isBatchMode;
        
        // Update upload area text
        if (this.isBatchMode) {
            this.uploadTitle.textContent = 'Drop your photos here';
            this.uploadSubtitle.textContent = 'or click to browse multiple files';
        } else {
            this.uploadTitle.textContent = 'Drop your photo here';
            this.uploadSubtitle.textContent = 'or click to browse';
        }
        
        // Clear current selection
        this.clearSelection();
    }

    handleFileSelect(files) {
        if (this.isBatchMode) {
            this.handleBatchFileSelect(files);
        } else {
            this.handleSingleFileSelect(files[0]);
        }
    }

    handleSingleFileSelect(file) {
        if (!file || !file.type.startsWith('image/')) {
            this.showError('Please select a valid image file.');
            return;
        }

        // Check file size (limit to 10MB)
        if (file.size > 10 * 1024 * 1024) {
            this.showError('Image size must be less than 10MB.');
            return;
        }

        this.selectedFile = file;
        this.displayImagePreview(file);
        this.validateForm();
    }

    handleBatchFileSelect(files) {
        if (!files || files.length === 0) return;
        
        const validFiles = [];
        const errors = [];
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            if (!file.type.startsWith('image/')) {
                errors.push(`${file.name}: Not a valid image file`);
                continue;
            }
            
            if (file.size > 10 * 1024 * 1024) {
                errors.push(`${file.name}: File size must be less than 10MB`);
                continue;
            }
            
            validFiles.push(file);
        }
        
        if (errors.length > 0) {
            this.showError(`Some files were skipped:\n${errors.join('\n')}`);
        }
        
        if (validFiles.length > 0) {
            this.selectedFiles = validFiles;
            this.displayBatchPreview(validFiles);
            this.validateForm();
        }
    }

    displayImagePreview(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.imagePreview.src = e.target.result;
            this.previewSection.style.display = 'block';
            this.uploadArea.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }

    displayBatchPreview(files) {
        this.batchImages.innerHTML = '';
        
        files.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageItem = document.createElement('div');
                imageItem.className = 'batch-image-item';
                imageItem.innerHTML = `
                    <img src="${e.target.result}" alt="${file.name}">
                    <button class="batch-image-remove" onclick="app.removeBatchImage(${index})">&times;</button>
                `;
                this.batchImages.appendChild(imageItem);
            };
            reader.readAsDataURL(file);
        });
        
        this.batchCount.textContent = `${files.length} image${files.length !== 1 ? 's' : ''} selected`;
        this.batchPreviewSection.style.display = 'block';
        this.uploadArea.style.display = 'none';
    }

    removeBatchImage(index) {
        this.selectedFiles.splice(index, 1);
        
        if (this.selectedFiles.length === 0) {
            this.clearSelection();
        } else {
            this.displayBatchPreview(this.selectedFiles);
            this.validateForm();
        }
    }

    removeAllImages() {
        this.clearSelection();
    }

    clearSelection() {
        this.selectedFile = null;
        this.selectedFiles = [];
        this.previewSection.style.display = 'none';
        this.batchPreviewSection.style.display = 'none';
        this.batchProgressSection.style.display = 'none';
        this.uploadArea.style.display = 'block';
        this.fileInput.value = '';
        this.validateForm();
    }

    removeImage() {
        this.selectedFile = null;
        this.previewSection.style.display = 'none';
        this.uploadArea.style.display = 'block';
        this.fileInput.value = '';
        this.validateForm();
    }

    handleApiKeyChange(e) {
        this.apiKey = e.target.value.trim();
        localStorage.setItem('gemini_api_key', this.apiKey);
        this.validateForm();
    }

    loadStoredApiKey() {
        const storedKey = localStorage.getItem('gemini_api_key');
        if (storedKey) {
            this.apiKey = storedKey;
            this.apiKeyInput.value = storedKey;
        }
    }

    async initDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('GeminiPhotoAnalyzer', 2); // Increment version to trigger migration
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const oldVersion = event.oldVersion;
                
                // Migrate from old 'analyses' table to new 'clothing_items' table
                if (oldVersion < 1) {
                    // First time setup - create clothing_items table
                    if (!db.objectStoreNames.contains('clothing_items')) {
                        const store = db.createObjectStore('clothing_items', { 
                            keyPath: 'id', 
                            autoIncrement: true 
                        });
                        
                        // Create indexes for efficient querying
                        store.createIndex('timestamp', 'timestamp', { unique: false });
                        store.createIndex('cloth_type', 'cloth_type', { unique: false });
                        store.createIndex('cloth_main_color', 'cloth_main_color', { unique: false });
                        store.createIndex('filename', 'filename', { unique: false });
                        store.createIndex('analysis_id', 'analysis_id', { unique: false });
                    }
                } else if (oldVersion < 2) {
                    // Migration from version 1 to 2
                    // Remove old 'analyses' table if it exists
                    if (db.objectStoreNames.contains('analyses')) {
                        db.deleteObjectStore('analyses');
                    }
                    
                    // Create new 'clothing_items' table
                    if (!db.objectStoreNames.contains('clothing_items')) {
                        const store = db.createObjectStore('clothing_items', { 
                            keyPath: 'id', 
                            autoIncrement: true 
                        });
                        
                        // Create indexes for efficient querying
                        store.createIndex('timestamp', 'timestamp', { unique: false });
                        store.createIndex('cloth_type', 'cloth_type', { unique: false });
                        store.createIndex('cloth_main_color', 'cloth_main_color', { unique: false });
                        store.createIndex('filename', 'filename', { unique: false });
                        store.createIndex('analysis_id', 'analysis_id', { unique: false });
                    }
                }
            };
        });
    }

    validateForm() {
        const hasImage = this.isBatchMode ? this.selectedFiles.length > 0 : this.selectedFile !== null;
        const hasPrompt = this.promptInput.value.trim().length > 0;
        const hasApiKey = this.apiKey.length > 0;
        
        this.analyzeBtn.disabled = !(hasImage && hasPrompt && hasApiKey);
        
        // Update button text
        const btnText = this.analyzeBtn.querySelector('.btn-text');
        if (this.isBatchMode && this.selectedFiles.length > 0) {
            btnText.textContent = `Analyze ${this.selectedFiles.length} Image${this.selectedFiles.length !== 1 ? 's' : ''}`;
        } else {
            btnText.textContent = 'Analyze Image';
        }
    }

    async analyzeImage() {
        if (this.isBatchMode) {
            await this.analyzeBatchImages();
        } else {
            await this.analyzeSingleImage();
        }
    }

    async analyzeSingleImage() {
        if (!this.selectedFile || !this.promptInput.value.trim() || !this.apiKey) {
            this.showError('Please provide an image, prompt, and API key.');
            return;
        }

        this.setLoading(true);
        this.hideResults();

        try {
            // Convert image to base64
            const base64Image = await this.fileToBase64(this.selectedFile);
            
            // Prepare the request
            const requestBody = {
                contents: [{
                    parts: [
                        { text: this.promptInput.value.trim() },
                        {
                            inline_data: {
                                mime_type: this.selectedFile.type,
                                data: base64Image
                            }
                        }
                    ]
                }],
                generationConfig: {
                    temperature: 0.4,
                    topK: 32,
                    topP: 1,
                    maxOutputTokens: 4096,
                }
            };

            // Make API call to Gemini
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${this.apiKey}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                const result = data.candidates[0].content.parts[0].text;
                this.displayResults(result);
                
                // Parse and save individual clothing items
                await this.parseAndSaveClothingItems(result);
            } else {
                throw new Error('No analysis results received from Gemini API');
            }

        } catch (error) {
            console.error('Analysis error:', error);
            this.showError(`Analysis failed: ${error.message}`);
        } finally {
            this.setLoading(false);
        }
    }

    async analyzeBatchImages() {
        if (!this.selectedFiles.length || !this.promptInput.value.trim() || !this.apiKey) {
            this.showError('Please provide images, prompt, and API key.');
            return;
        }

        this.setLoading(true);
        this.hideResults();
        this.showBatchProgress();

        const totalFiles = this.selectedFiles.length;
        let processedCount = 0;
        let successCount = 0;
        let errorCount = 0;

        // Initialize progress
        this.updateProgress(0, totalFiles, 'Starting batch analysis...');

        for (let i = 0; i < this.selectedFiles.length; i++) {
            const file = this.selectedFiles[i];
            
            try {
                this.updateProgress(processedCount, totalFiles, `Processing ${file.name}...`);
                this.addBatchResult(file.name, 'processing', 'Processing...');

                // Convert image to base64
                const base64Image = await this.fileToBase64(file);
                
                // Prepare the request
                const requestBody = {
                    contents: [{
                        parts: [
                            { text: this.promptInput.value.trim() },
                            {
                                inline_data: {
                                    mime_type: file.type,
                                    data: base64Image
                                }
                            }
                        ]
                    }],
                    generationConfig: {
                        temperature: 0.4,
                        topK: 32,
                        topP: 1,
                        maxOutputTokens: 4096,
                    }
                };

                // Make API call to Gemini
                const response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${this.apiKey}`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(requestBody)
                    }
                );

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                
                if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                    const result = data.candidates[0].content.parts[0].text;
                    
                    // Parse and save individual clothing items
                    await this.parseAndSaveClothingItemsWithFile(result, file);
                    
                    this.updateBatchResult(file.name, 'success', 'Success');
                    successCount++;
                } else {
                    throw new Error('No analysis results received from Gemini API');
                }

            } catch (error) {
                console.error(`Error processing ${file.name}:`, error);
                this.updateBatchResult(file.name, 'error', `Error: ${error.message}`);
                errorCount++;
            }

            processedCount++;
            this.updateProgress(processedCount, totalFiles, `Completed ${processedCount} of ${totalFiles} images`);
        }

        // Final results
        this.updateProgress(totalFiles, totalFiles, `Batch complete! ${successCount} successful, ${errorCount} errors`);
        this.showSuccess(`Batch analysis complete! ${successCount} images processed successfully, ${errorCount} errors.`);
        
        this.setLoading(false);
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1]; // Remove data:image/...;base64, prefix
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    createThumbnail(file, maxWidth = 150, maxHeight = 150, quality = 0.7) {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            img.onload = () => {
                // Calculate thumbnail dimensions
                let { width, height } = img;
                
                if (width > height) {
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height;
                        height = maxHeight;
                    }
                }
                
                // Set canvas dimensions
                canvas.width = width;
                canvas.height = height;
                
                // Draw and resize image
                ctx.drawImage(img, 0, 0, width, height);
                
                // Convert to base64
                const thumbnailDataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(thumbnailDataUrl);
            };
            
            img.onerror = reject;
            img.src = URL.createObjectURL(file);
        });
    }

    displayResults(result) {
        this.resultsContent.textContent = result;
        this.resultsSection.style.display = 'block';
        this.resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    hideResults() {
        this.resultsSection.style.display = 'none';
    }

    setLoading(loading) {
        this.analyzeBtn.disabled = loading;
        this.btnText.style.display = loading ? 'none' : 'inline';
        this.btnLoading.style.display = loading ? 'inline' : 'none';
    }

    async parseAndSaveClothingItems(result) {
        await this.parseAndSaveClothingItemsWithFile(result, this.selectedFile);
    }

    async parseAndSaveClothingItemsWithFile(result, file) {
        try {
            // Create thumbnail for this analysis
            let thumbnailDataUrl = null;
            try {
                thumbnailDataUrl = await this.createThumbnail(file);
            } catch (thumbnailError) {
                console.warn('Failed to create thumbnail:', thumbnailError);
            }

            // Try to parse the JSON response
            let parsedData;
            try {
                // Extract JSON from the response (in case it's wrapped in text)
                const jsonMatch = result.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    parsedData = JSON.parse(jsonMatch[0]);
                } else {
                    parsedData = JSON.parse(result);
                }
            } catch (parseError) {
                console.warn('Could not parse JSON response, saving as text analysis');
                // If JSON parsing fails, save as a single text entry
                await this.saveClothingItem({
                    timestamp: new Date().toISOString(),
                    cloth_type: 'unknown',
                    cloth_main_color: 'unknown',
                    cloth_all_colors: ['unknown'],
                    description: result,
                    filename: file.name,
                    analysis_id: Date.now(), // Use timestamp as analysis ID
                    thumbnail: thumbnailDataUrl,
                    tags: []
                });
                return;
            }

            // Generate a unique analysis ID for this batch
            const analysisId = Date.now();
            
            // Save each clothing item individually
            if (parsedData.items && Array.isArray(parsedData.items)) {
                for (const item of parsedData.items) {
                    await this.saveClothingItem({
                        timestamp: new Date().toISOString(),
                        cloth_type: item.type || 'unknown',
                        cloth_main_color: item.color?.main || 'unknown',
                        cloth_all_colors: item.color?.all_colors || ['unknown'],
                        description: item.description || 'No description provided',
                        filename: file.name,
                        analysis_id: analysisId,
                        thumbnail: thumbnailDataUrl,
                        tags: []
                    });
                }
                console.log(`Saved ${parsedData.items.length} clothing items to database`);
            } else {
                console.warn('No items array found in response');
            }
        } catch (error) {
            console.error('Error parsing and saving clothing items:', error);
            this.showError('Failed to save clothing items to database');
        }
    }

    async saveClothingItem(data) {
        if (!this.db) {
            console.warn('Database not initialized');
            return;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readwrite');
            const store = transaction.objectStore('clothing_items');
            const request = store.add(data);
            
            request.onsuccess = () => {
                console.log('Clothing item saved to database');
                resolve(request.result);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async getAllClothingItems() {
        if (!this.db) {
            console.warn('Database not initialized');
            return [];
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readonly');
            const store = transaction.objectStore('clothing_items');
            const index = store.index('timestamp');
            const request = index.openCursor(null, 'prev'); // Get newest first
            
            const results = [];
            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    results.push(cursor.value);
                    cursor.continue();
                } else {
                    resolve(results);
                }
            };
            request.onerror = () => reject(request.error);
        });
    }

    async deleteClothingItem(id) {
        if (!this.db) {
            console.warn('Database not initialized');
            return;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readwrite');
            const store = transaction.objectStore('clothing_items');
            const request = store.delete(id);
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async exportData() {
        try {
            const clothingItems = await this.getAllClothingItems();
            const exportData = {
                exportDate: new Date().toISOString(),
                totalItems: clothingItems.length,
                clothingItems: clothingItems
            };
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `closet-items-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showSuccess('Data exported successfully!');
        } catch (error) {
            console.error('Export error:', error);
            this.showError('Failed to export data');
        }
    }

    async toggleHistory() {
        if (!this.historySection) return;
        
        if (this.historySection.style.display === 'none' || !this.historySection.style.display) {
            await this.loadHistory();
            this.historySection.style.display = 'block';
        } else {
            this.historySection.style.display = 'none';
        }
    }

    async loadHistory() {
        try {
            const clothingItems = await this.getAllClothingItems();
            const historyContent = document.getElementById('historyContent');
            
            // Update stats
            this.updateHistoryStats(clothingItems);
            
            if (clothingItems.length === 0) {
                historyContent.innerHTML = '<p>No clothing items found.</p>';
                return;
            }
            
            let html = '<div class="history-list">';
            clothingItems.forEach(item => {
                const date = new Date(item.timestamp).toLocaleString();
                const allColors = Array.isArray(item.cloth_all_colors) ? item.cloth_all_colors.join(', ') : item.cloth_all_colors;
                const thumbnailHtml = item.thumbnail ? `<img src="${item.thumbnail}" alt="Thumbnail" class="history-thumbnail">` : '<div class="history-thumbnail-placeholder">📷</div>';
                
                html += `
                    <div class="history-item" data-id="${item.id}">
                        <div class="history-item-header">
                            <input type="checkbox" class="history-checkbox" data-id="${item.id}">
                            <div class="history-thumbnail-container">
                                ${thumbnailHtml}
                            </div>
                            <div class="history-header">
                                <h4>${item.cloth_type} - ${item.cloth_main_color}</h4>
                                <span class="history-date">${date}</span>
                                <div class="history-actions">
                                    <button class="btn btn-small btn-secondary" onclick="app.editClothingItem(${item.id})">Edit</button>
                                    <button class="btn btn-small btn-danger" onclick="app.deleteClothingItem(${item.id})">Delete</button>
                                </div>
                            </div>
                        </div>
                        <div class="history-prompt"><strong>Type:</strong> ${item.cloth_type}</div>
                        <div class="history-result"><strong>Description:</strong> ${item.description}</div>
                        <div class="history-meta">
                            <small>Main Color: ${item.cloth_main_color} • All Colors: ${allColors} • File: ${item.filename}</small>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
            
            historyContent.innerHTML = html;
            
            // Add checkbox event listeners
            this.attachCheckboxListeners();
        } catch (error) {
            console.error('Error loading history:', error);
            this.showError('Failed to load history');
        }
    }

    showError(message) {
        // Create or update error message
        let errorDiv = document.querySelector('.error-message');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            document.querySelector('.action-section').appendChild(errorDiv);
        }
        errorDiv.textContent = message;
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (errorDiv) {
                errorDiv.remove();
            }
        }, 5000);
    }

    showBatchProgress() {
        this.batchProgressSection.style.display = 'block';
        this.batchResults.innerHTML = '';
    }

    updateProgress(current, total, text) {
        const percentage = (current / total) * 100;
        this.progressFill.style.width = `${percentage}%`;
        this.progressText.textContent = text;
        this.progressCount.textContent = `${current} / ${total}`;
    }

    addBatchResult(filename, status, message) {
        const resultItem = document.createElement('div');
        resultItem.className = 'batch-result-item';
        resultItem.innerHTML = `
            <span class="batch-result-filename">${filename}</span>
            <span class="batch-result-status ${status}">${message}</span>
        `;
        this.batchResults.appendChild(resultItem);
    }

    updateBatchResult(filename, status, message) {
        const resultItems = this.batchResults.querySelectorAll('.batch-result-item');
        for (let item of resultItems) {
            const filenameSpan = item.querySelector('.batch-result-filename');
            if (filenameSpan && filenameSpan.textContent === filename) {
                const statusSpan = item.querySelector('.batch-result-status');
                statusSpan.className = `batch-result-status ${status}`;
                statusSpan.textContent = message;
                break;
            }
        }
    }

    showSuccess(message) {
        // Create or update success message
        let successDiv = document.querySelector('.success-message');
        if (!successDiv) {
            successDiv = document.createElement('div');
            successDiv.className = 'success-message';
            document.querySelector('.action-section').appendChild(successDiv);
        }
        successDiv.textContent = message;
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            if (successDiv) {
                successDiv.remove();
            }
        }, 3000);
    }

    updateHistoryStats(clothingItems) {
        if (!this.historyStats) return;
        
        const total = clothingItems.length;
        const oldestDate = clothingItems.length > 0 ? new Date(clothingItems[clothingItems.length - 1].timestamp).toLocaleDateString() : 'N/A';
        const newestDate = clothingItems.length > 0 ? new Date(clothingItems[0].timestamp).toLocaleDateString() : 'N/A';
        
        // Count unique types and colors
        const types = [...new Set(clothingItems.map(item => item.cloth_type))];
        const colors = [...new Set(clothingItems.map(item => item.cloth_main_color))];
        
        this.historyStats.innerHTML = `
            <strong>Total Items:</strong> ${total} | 
            <strong>Types:</strong> ${types.length} (${types.join(', ')}) | 
            <strong>Colors:</strong> ${colors.length} (${colors.join(', ')}) | 
            <strong>Date Range:</strong> ${oldestDate} - ${newestDate}
        `;
    }

    attachCheckboxListeners() {
        const checkboxes = document.querySelectorAll('.history-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                this.updateSelectionState();
            });
        });
    }

    updateSelectionState() {
        const checkboxes = document.querySelectorAll('.history-checkbox');
        const checkedBoxes = document.querySelectorAll('.history-checkbox:checked');
        const historyItems = document.querySelectorAll('.history-item');
        
        // Update item selection styling
        checkboxes.forEach(checkbox => {
            const item = checkbox.closest('.history-item');
            if (checkbox.checked) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });
        
        // Update button states
        this.deleteSelectedBtn.disabled = checkedBoxes.length === 0;
        this.selectAllBtn.textContent = checkedBoxes.length === checkboxes.length ? 'Deselect All' : 'Select All';
    }

    toggleSelectAll() {
        const checkboxes = document.querySelectorAll('.history-checkbox');
        const allChecked = Array.from(checkboxes).every(cb => cb.checked);
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = !allChecked;
        });
        
        this.updateSelectionState();
    }

    async deleteSelected() {
        const checkedBoxes = document.querySelectorAll('.history-checkbox:checked');
        if (checkedBoxes.length === 0) return;
        
        if (!confirm(`Are you sure you want to delete ${checkedBoxes.length} selected clothing item(s)?`)) {
            return;
        }
        
        try {
            for (const checkbox of checkedBoxes) {
                const id = parseInt(checkbox.dataset.id);
                await this.deleteClothingItem(id);
            }
            await this.loadHistory();
            this.showSuccess(`Deleted ${checkedBoxes.length} clothing item(s) successfully!`);
        } catch (error) {
            console.error('Error deleting selected items:', error);
            this.showError('Failed to delete selected items');
        }
    }

    async clearAllHistory() {
        const clothingItems = await this.getAllClothingItems();
        if (clothingItems.length === 0) return;
        
        if (!confirm(`Are you sure you want to delete ALL ${clothingItems.length} clothing item(s)? This action cannot be undone.`)) {
            return;
        }
        
        try {
            for (const item of clothingItems) {
                await this.deleteClothingItem(item.id);
            }
            await this.loadHistory();
            this.showSuccess('All clothing items cleared successfully!');
        } catch (error) {
            console.error('Error clearing history:', error);
            this.showError('Failed to clear history');
        }
    }

    async editClothingItem(id) {
        try {
            const item = await this.getClothingItemById(id);
            if (!item) {
                this.showError('Clothing item not found');
                return;
            }
            
            this.currentEditId = id;
            this.editPrompt.value = item.cloth_type;
            this.editResult.value = item.description;
            this.editFilename.value = item.filename;
            
            this.editModal.style.display = 'flex';
        } catch (error) {
            console.error('Error loading clothing item for edit:', error);
            this.showError('Failed to load clothing item for editing');
        }
    }

    async getClothingItemById(id) {
        if (!this.db) return null;

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readonly');
            const store = transaction.objectStore('clothing_items');
            const request = store.get(id);
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async updateClothingItem(id, data) {
        if (!this.db) return;

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readwrite');
            const store = transaction.objectStore('clothing_items');
            const request = store.put({ ...data, id: id });
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async saveEditChanges() {
        if (!this.currentEditId) return;
        
        try {
            const originalItem = await this.getClothingItemById(this.currentEditId);
            if (!originalItem) {
                this.showError('Original clothing item not found');
                return;
            }
            
            const updatedData = {
                ...originalItem,
                cloth_type: this.editPrompt.value.trim(),
                description: this.editResult.value.trim(),
                filename: this.editFilename.value.trim(),
                lastModified: new Date().toISOString()
            };
            
            await this.updateClothingItem(this.currentEditId, updatedData);
            this.closeEditModal();
            await this.loadHistory();
            this.showSuccess('Clothing item updated successfully!');
        } catch (error) {
            console.error('Error saving edit:', error);
            this.showError('Failed to save changes');
        }
    }

    closeEditModal() {
        this.editModal.style.display = 'none';
        this.currentEditId = null;
        this.editPrompt.value = '';
        this.editResult.value = '';
        this.editFilename.value = '';
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new GeminiPhotoAnalyzer();
});
