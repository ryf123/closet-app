class ClosetCollection {
    constructor() {
        this.db = null;
        this.allItems = [];
        this.filteredItems = [];
        this.selectedItems = new Set();
        this.currentEditId = null;
        this.initializeElements();
        this.attachEventListeners();
        this.initDatabase();
    }

    initializeElements() {
        this.searchInput = document.getElementById('searchInput');
        this.clearSearchBtn = document.getElementById('clearSearch');
        this.typeFilter = document.getElementById('typeFilter');
        this.colorFilter = document.getElementById('colorFilter');
        this.selectAllBtn = document.getElementById('selectAllBtn');
        this.deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.collectionStats = document.getElementById('collectionStats');
        this.collectionGrid = document.getElementById('collectionGrid');
        this.noItems = document.getElementById('noItems');
        this.editModal = document.getElementById('editModal');
        this.closeModal = document.getElementById('closeModal');
        this.saveEdit = document.getElementById('saveEdit');
        this.cancelEdit = document.getElementById('cancelEdit');
        this.editPrompt = document.getElementById('editPrompt');
        this.editResult = document.getElementById('editResult');
        this.editTags = document.getElementById('editTags');
        this.editFilename = document.getElementById('editFilename');
        this.tagFilter = document.getElementById('tagFilter');
    }

    attachEventListeners() {
        // Search and filter events
        this.searchInput.addEventListener('input', () => this.applyFilters());
        this.clearSearchBtn.addEventListener('click', () => this.clearSearch());
        this.typeFilter.addEventListener('change', () => this.applyFilters());
        this.colorFilter.addEventListener('change', () => this.applyFilters());
        this.tagFilter.addEventListener('change', () => this.applyFilters());
        
        // Selection events
        this.selectAllBtn.addEventListener('click', () => this.toggleSelectAll());
        this.deleteSelectedBtn.addEventListener('click', () => this.deleteSelected());
        this.exportBtn.addEventListener('click', () => this.exportCollection());
        
        // Modal events
        this.closeModal.addEventListener('click', () => this.closeEditModal());
        this.cancelEdit.addEventListener('click', () => this.closeEditModal());
        this.saveEdit.addEventListener('click', () => this.saveEditChanges());
        
        // Close modal when clicking outside
        this.editModal.addEventListener('click', (e) => {
            if (e.target === this.editModal) {
                this.closeEditModal();
            }
        });
    }

    async initDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('GeminiPhotoAnalyzer', 2);
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                this.loadCollection();
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                // Database migration handled in main script
            };
        });
    }

    async loadCollection() {
        try {
            this.allItems = await this.getAllClothingItems();
            this.populateTypeFilter();
            this.populateColorFilter();
            this.populateTagFilter();
            this.applyFilters();
            this.updateStats();
        } catch (error) {
            console.error('Error loading collection:', error);
            this.showError('Failed to load collection');
        }
    }

    async getAllClothingItems() {
        if (!this.db) return [];

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readonly');
            const store = transaction.objectStore('clothing_items');
            const index = store.index('timestamp');
            const request = index.openCursor(null, 'prev');
            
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

    populateColorFilter() {
        const colors = [...new Set(this.allItems.map(item => item.cloth_main_color))].sort();
        this.colorFilter.innerHTML = '<option value="">All Colors</option>';
        colors.forEach(color => {
            const option = document.createElement('option');
            option.value = color;
            option.textContent = color.charAt(0).toUpperCase() + color.slice(1);
            this.colorFilter.appendChild(option);
        });
    }

    populateTypeFilter() {
        const types = [...new Set(this.allItems.map(item => item.cloth_type))].sort();
        this.typeFilter.innerHTML = '<option value="">All Types</option>';
        types.forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = type.charAt(0).toUpperCase() + type.slice(1);
            this.typeFilter.appendChild(option);
        });
    }

    populateTagFilter() {
        const allTags = new Set();
        this.allItems.forEach(item => {
            if (item.tags && Array.isArray(item.tags)) {
                item.tags.forEach(tag => allTags.add(tag.trim()));
            }
        });
        
        const sortedTags = [...allTags].sort();
        this.tagFilter.innerHTML = '<option value="">All Tags</option>';
        sortedTags.forEach(tag => {
            const option = document.createElement('option');
            option.value = tag;
            option.textContent = tag;
            this.tagFilter.appendChild(option);
        });
    }

    applyFilters() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const typeFilter = this.typeFilter.value;
        const colorFilter = this.colorFilter.value;
        const tagFilter = this.tagFilter.value;

        this.filteredItems = this.allItems.filter(item => {
            const matchesSearch = !searchTerm || 
                item.cloth_type.toLowerCase().includes(searchTerm) ||
                item.description.toLowerCase().includes(searchTerm) ||
                item.filename.toLowerCase().includes(searchTerm) ||
                (item.tags && item.tags.some(tag => tag.toLowerCase().includes(searchTerm)));
            
            const matchesType = !typeFilter || item.cloth_type === typeFilter;
            const matchesColor = !colorFilter || item.cloth_main_color === colorFilter;
            const matchesTag = !tagFilter || (item.tags && item.tags.includes(tagFilter));

            return matchesSearch && matchesType && matchesColor && matchesTag;
        });

        // Sort by color when displaying items (either all types or specific type)
        if (!colorFilter) {
            this.filteredItems.sort((a, b) => {
                return a.cloth_main_color.localeCompare(b.cloth_main_color);
            });
        }

        this.renderCollection();
        this.updateStats();
    }

    clearSearch() {
        this.searchInput.value = '';
        this.applyFilters();
    }

    renderCollection() {
        if (this.filteredItems.length === 0) {
            this.collectionGrid.style.display = 'none';
            this.noItems.style.display = 'block';
            return;
        }

        this.collectionGrid.style.display = 'grid';
        this.noItems.style.display = 'none';

        let html = '';
        this.filteredItems.forEach(item => {
            const date = new Date(item.timestamp).toLocaleDateString();
            const allColors = Array.isArray(item.cloth_all_colors) ? item.cloth_all_colors.join(', ') : item.cloth_all_colors;
            const thumbnailHtml = item.thumbnail ? 
                `<img src="${item.thumbnail}" alt="Thumbnail" class="collection-thumbnail">` : 
                '<div class="collection-thumbnail-placeholder">📷</div>';
            
            const tagsHtml = item.tags && item.tags.length > 0 ? 
                `<div class="collection-tags">${item.tags.map(tag => `<span class="collection-tag">${tag}</span>`).join('')}</div>` : '';
            
            const isSelected = this.selectedItems.has(item.id);
            
            html += `
                <div class="collection-item ${isSelected ? 'selected' : ''}" data-id="${item.id}">
                    <div class="collection-item-header">
                        <input type="checkbox" class="collection-checkbox" data-id="${item.id}" ${isSelected ? 'checked' : ''}>
                        ${thumbnailHtml}
                        <div class="collection-item-info">
                            <h3 class="collection-item-title">${item.cloth_type} - ${item.cloth_main_color}</h3>
                            <div class="collection-item-type">${item.cloth_type}</div>
                            <div class="collection-item-date">${date}</div>
                        </div>
                    </div>
                    <div class="collection-item-description">${item.description}</div>
                    ${tagsHtml}
                    <div class="collection-item-meta">
                        <span class="collection-meta-tag">${item.cloth_main_color}</span>
                        <span class="collection-meta-tag">${item.filename}</span>
                    </div>
                    <div class="collection-item-actions">
                        <button class="btn btn-small btn-secondary" onclick="collection.editItem(${item.id})">Edit</button>
                        <button class="btn btn-small btn-danger" onclick="collection.deleteItem(${item.id})">Delete</button>
                    </div>
                </div>
            `;
        });

        this.collectionGrid.innerHTML = html;
        this.attachCheckboxListeners();
    }

    attachCheckboxListeners() {
        const checkboxes = document.querySelectorAll('.collection-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const id = parseInt(e.target.dataset.id);
                if (e.target.checked) {
                    this.selectedItems.add(id);
                } else {
                    this.selectedItems.delete(id);
                }
                this.updateSelectionState();
            });
        });
    }

    updateSelectionState() {
        const items = document.querySelectorAll('.collection-item');
        items.forEach(item => {
            const id = parseInt(item.dataset.id);
            if (this.selectedItems.has(id)) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });

        this.deleteSelectedBtn.disabled = this.selectedItems.size === 0;
        this.selectAllBtn.textContent = this.selectedItems.size === this.filteredItems.length ? 'Deselect All' : 'Select All';
    }

    toggleSelectAll() {
        const allSelected = this.selectedItems.size === this.filteredItems.length;
        
        if (allSelected) {
            this.selectedItems.clear();
        } else {
            this.filteredItems.forEach(item => this.selectedItems.add(item.id));
        }
        
        this.renderCollection();
        this.updateSelectionState();
    }

    updateStats() {
        const total = this.filteredItems.length;
        const types = [...new Set(this.filteredItems.map(item => item.cloth_type))];
        const colors = [...new Set(this.filteredItems.map(item => item.cloth_main_color))];
        
        this.collectionStats.innerHTML = `
            <strong>Showing ${total} items</strong> | 
            <strong>Types:</strong> ${types.length} (${types.join(', ')}) | 
            <strong>Colors:</strong> ${colors.length} (${colors.join(', ')})
        `;
    }

    async deleteSelected() {
        if (this.selectedItems.size === 0) return;
        
        if (!confirm(`Are you sure you want to delete ${this.selectedItems.size} selected item(s)?`)) {
            return;
        }
        
        try {
            for (const id of this.selectedItems) {
                await this.deleteClothingItem(id);
            }
            this.selectedItems.clear();
            await this.loadCollection();
            this.showSuccess(`Deleted ${this.selectedItems.size} item(s) successfully!`);
        } catch (error) {
            console.error('Error deleting selected items:', error);
            this.showError('Failed to delete selected items');
        }
    }

    async deleteItem(id) {
        if (!confirm('Are you sure you want to delete this item?')) {
            return;
        }
        
        try {
            await this.deleteClothingItem(id);
            this.selectedItems.delete(id);
            await this.loadCollection();
            this.showSuccess('Item deleted successfully!');
        } catch (error) {
            console.error('Error deleting item:', error);
            this.showError('Failed to delete item');
        }
    }

    async deleteClothingItem(id) {
        if (!this.db) return;

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['clothing_items'], 'readwrite');
            const store = transaction.objectStore('clothing_items');
            const request = store.delete(id);
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async editItem(id) {
        try {
            const item = await this.getClothingItemById(id);
            if (!item) {
                this.showError('Item not found');
                return;
            }
            
            this.currentEditId = id;
            this.editPrompt.value = item.cloth_type;
            this.editResult.value = item.description;
            this.editTags.value = item.tags ? item.tags.join(', ') : '';
            this.editFilename.value = item.filename;
            
            this.editModal.style.display = 'flex';
        } catch (error) {
            console.error('Error loading item for edit:', error);
            this.showError('Failed to load item for editing');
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

    async saveEditChanges() {
        if (!this.currentEditId) return;
        
        try {
            const originalItem = await this.getClothingItemById(this.currentEditId);
            if (!originalItem) {
                this.showError('Original item not found');
                return;
            }
            
            const tags = this.editTags.value.trim() ? 
                this.editTags.value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : 
                [];

            const updatedData = {
                ...originalItem,
                cloth_type: this.editPrompt.value.trim(),
                description: this.editResult.value.trim(),
                tags: tags,
                filename: this.editFilename.value.trim(),
                lastModified: new Date().toISOString()
            };
            
            await this.updateClothingItem(this.currentEditId, updatedData);
            this.closeEditModal();
            await this.loadCollection();
            this.showSuccess('Item updated successfully!');
        } catch (error) {
            console.error('Error saving edit:', error);
            this.showError('Failed to save changes');
        }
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

    closeEditModal() {
        this.editModal.style.display = 'none';
        this.currentEditId = null;
        this.editPrompt.value = '';
        this.editResult.value = '';
        this.editTags.value = '';
        this.editFilename.value = '';
    }

    async exportCollection() {
        try {
            const exportData = {
                exportDate: new Date().toISOString(),
                totalItems: this.filteredItems.length,
                filters: {
                    search: this.searchInput.value,
                    type: this.typeFilter.value,
                    color: this.colorFilter.value,
                    tag: this.tagFilter.value
                },
                clothingItems: this.filteredItems
            };
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `closet-collection-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showSuccess('Collection exported successfully!');
        } catch (error) {
            console.error('Export error:', error);
            this.showError('Failed to export collection');
        }
    }

    showError(message) {
        // Create or update error message
        let errorDiv = document.querySelector('.error-message');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            document.querySelector('.collection-controls').appendChild(errorDiv);
        }
        errorDiv.textContent = message;
        
        setTimeout(() => {
            if (errorDiv) {
                errorDiv.remove();
            }
        }, 5000);
    }

    showSuccess(message) {
        // Create or update success message
        let successDiv = document.querySelector('.success-message');
        if (!successDiv) {
            successDiv = document.createElement('div');
            successDiv.className = 'success-message';
            document.querySelector('.collection-controls').appendChild(successDiv);
        }
        successDiv.textContent = message;
        
        setTimeout(() => {
            if (successDiv) {
                successDiv.remove();
            }
        }, 3000);
    }
}

// Initialize the collection when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.collection = new ClosetCollection();
});
