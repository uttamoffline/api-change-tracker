// Simple, reliable API Change Tracker implementation
class APIChangeTracker {
    constructor() {
        this.isMonitoring = false;
        this.monitoringInterval = null;
        this.currentData = null;
        this.changeHistory = [];
        this.totalChecks = 0;
        this.totalChanges = 0;
        this.lastCheckTime = null;
        this.lastChangeTime = null;
        this.currentUrl = '';
        this.intervalDuration = 60; // default 1 minute
        
        this.initializeElements();
        this.bindEvents();
        this.updateUI();
        console.log('API Change Tracker initialized');
    }

    initializeElements() {
        this.elements = {
            apiUrl: document.getElementById('apiUrl'),
            monitoringInterval: document.getElementById('monitoringInterval'),
            startBtn: document.getElementById('startBtn'),
            stopBtn: document.getElementById('stopBtn'),
            testBtn: document.getElementById('testBtn'),
            monitoringStatus: document.getElementById('monitoringStatus'),
            lastCheck: document.getElementById('lastCheck'),
            totalChecks: document.getElementById('totalChecks'),
            changesCount: document.getElementById('changesCount'),
            integrationJson: document.getElementById('integrationJson'),
            latestChanges: document.getElementById('latestChanges'),
            changeHistory: document.getElementById('changeHistory'),
            errorDisplay: document.getElementById('errorDisplay'),
            resultsSection: document.getElementById('resultsSection'),
            historySection: document.getElementById('historySection'),
            errorSection: document.getElementById('errorSection'),
            urlError: document.getElementById('urlError')
        };
        
        // Verify all elements exist
        for (const [key, element] of Object.entries(this.elements)) {
            if (!element) {
                console.error(`Element not found: ${key}`);
            }
        }
    }

    bindEvents() {
        // Use arrow functions to maintain 'this' context
        this.elements.startBtn.onclick = () => {
            console.log('Start button clicked');
            this.startMonitoring();
        };
        
        this.elements.stopBtn.onclick = () => {
            console.log('Stop button clicked');
            this.stopMonitoring();
        };
        
        this.elements.testBtn.onclick = () => {
            console.log('Test button clicked');
            this.testConnection();
        };
        
        this.elements.apiUrl.oninput = () => {
            this.validateUrl();
        };
        
        this.elements.monitoringInterval.onchange = (e) => {
            this.intervalDuration = parseInt(e.target.value);
            console.log('Interval changed to:', this.intervalDuration, 'seconds');
        };
    }

    validateUrl() {
        const url = this.elements.apiUrl.value.trim();
        const urlError = this.elements.urlError;
        
        if (!url) {
            urlError.textContent = '';
            return false;
        }

        try {
            new URL(url);
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                throw new Error('Invalid protocol');
            }
            urlError.textContent = '';
            return true;
        } catch (error) {
            urlError.textContent = 'Please enter a valid HTTP or HTTPS URL';
            return false;
        }
    }

    async testConnection() {
        const url = this.elements.apiUrl.value.trim();
        
        if (!this.validateUrl()) {
            this.showTestResult('Please enter a valid URL first', 'error');
            return;
        }

        this.elements.testBtn.disabled = true;
        this.elements.testBtn.textContent = 'Testing...';

        try {
            console.log('Testing connection to:', url);
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                }
            });

            console.log('Response received:', response.status, response.statusText);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('JSON data received:', Object.keys(data).length, 'properties');
            
            this.showTestResult(`✅ Connection successful! Received JSON data with ${Object.keys(data).length} properties.`, 'success');
            
        } catch (error) {
            console.error('Test connection error:', error);
            this.showTestResult(`❌ Connection failed: ${error.message}`, 'error');
        } finally {
            this.elements.testBtn.disabled = false;
            this.elements.testBtn.textContent = 'Test Connection';
        }
    }

    showTestResult(message, type) {
        // Remove existing test result
        const existing = document.querySelector('.test-result');
        if (existing) {
            existing.remove();
        }

        const resultDiv = document.createElement('div');
        resultDiv.className = `test-result test-result--${type}`;
        resultDiv.textContent = message;
        
        this.elements.apiUrl.parentNode.appendChild(resultDiv);
        
        setTimeout(() => {
            if (resultDiv.parentNode) {
                resultDiv.remove();
            }
        }, 8000);
    }

    async startMonitoring() {
        console.log('Starting monitoring...');
        
        const url = this.elements.apiUrl.value.trim();
        
        if (!this.validateUrl()) {
            this.showTestResult('Please enter a valid URL first', 'error');
            return;
        }

        this.currentUrl = url;
        
        this.isMonitoring = true;
        this.currentData = null;
        this.totalChecks = 0;
        this.totalChanges = 0;
        this.lastCheckTime = null;
        this.lastChangeTime = null;
        this.changeHistory = [];
        
        // Update UI immediately to show monitoring is active
        this.updateUI();
        
        // Perform initial check
        await this.checkForChanges();
        
        // Set up interval
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
        }
        
        this.monitoringInterval = setInterval(() => {
            this.checkForChanges();
        }, this.intervalDuration * 1000);

        console.log('Monitoring started successfully');
        this.hideError();
    }

    stopMonitoring() {
        console.log('Stopping monitoring...');
        
        this.isMonitoring = false;
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        this.updateUI();
        console.log('Monitoring stopped');
    }

    async checkForChanges() {
        console.log('Checking for changes...');
        
        try {
            const response = await fetch(this.currentUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                },
                cache: 'no-cache'
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const newData = await response.json();
            this.totalChecks++;
            this.lastCheckTime = new Date();

            console.log('Data fetched successfully. Total checks:', this.totalChecks);

            if (this.currentData !== null) {
                const changes = this.detectChanges(this.currentData, newData);
                
                if (changes.length > 0) {
                    this.totalChanges++;
                    this.lastChangeTime = new Date();
                    this.addToHistory(changes);
                    this.displayChanges(changes);
                    console.log('Changes detected:', changes.length);
                }
            } else {
                console.log('Initial data stored');
            }

            this.currentData = newData;
            this.updateUI();
            this.hideError();

        } catch (error) {
            console.error('Check failed:', error);
            this.showError(`Failed to fetch data: ${error.message}`);
            this.updateUI(); // Still update UI to show last check time
        }
    }

    detectChanges(oldData, newData, path = '') {
        const changes = [];
        
        if (typeof oldData !== typeof newData) {
            changes.push({
                type: 'modified',
                path: path || 'root',
                oldValue: oldData,
                newValue: newData
            });
            return changes;
        }

        if (oldData === null || newData === null || typeof oldData !== 'object') {
            if (oldData !== newData) {
                changes.push({
                    type: 'modified',
                    path: path || 'root',
                    oldValue: oldData,
                    newValue: newData
                });
            }
            return changes;
        }

        if (Array.isArray(oldData) && Array.isArray(newData)) {
            const maxLength = Math.max(oldData.length, newData.length);
            
            for (let i = 0; i < maxLength; i++) {
                const currentPath = path ? `${path}[${i}]` : `[${i}]`;
                
                if (i >= oldData.length) {
                    changes.push({
                        type: 'added',
                        path: currentPath,
                        newValue: newData[i]
                    });
                } else if (i >= newData.length) {
                    changes.push({
                        type: 'removed',
                        path: currentPath,
                        oldValue: oldData[i]
                    });
                } else {
                    changes.push(...this.detectChanges(oldData[i], newData[i], currentPath));
                }
            }
        } else if (!Array.isArray(oldData) && !Array.isArray(newData)) {
            const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
            
            for (const key of allKeys) {
                const currentPath = path ? `${path}.${key}` : key;
                
                if (!(key in oldData)) {
                    changes.push({
                        type: 'added',
                        path: currentPath,
                        newValue: newData[key]
                    });
                } else if (!(key in newData)) {
                    changes.push({
                        type: 'removed',
                        path: currentPath,
                        oldValue: oldData[key]
                    });
                } else {
                    changes.push(...this.detectChanges(oldData[key], newData[key], currentPath));
                }
            }
        } else {
            changes.push({
                type: 'modified',
                path: path || 'root',
                oldValue: oldData,
                newValue: newData
            });
        }

        return changes;
    }

    addToHistory(changes) {
        const historyEntry = {
            timestamp: new Date(),
            changes: changes,
            changeCount: changes.length,
            summary: this.generateChangeSummary(changes)
        };

        this.changeHistory.unshift(historyEntry);
        
        if (this.changeHistory.length > 10) {
            this.changeHistory = this.changeHistory.slice(0, 10);
        }

        this.displayHistory();
    }

    generateChangeSummary(changes) {
        const counts = {
            added: changes.filter(c => c.type === 'added').length,
            removed: changes.filter(c => c.type === 'removed').length,
            modified: changes.filter(c => c.type === 'modified').length
        };

        const parts = [];
        if (counts.added > 0) parts.push(`${counts.added} added`);
        if (counts.removed > 0) parts.push(`${counts.removed} removed`);
        if (counts.modified > 0) parts.push(`${counts.modified} modified`);

        return parts.join(', ') || 'Changes detected';
    }

    displayChanges(changes) {
        const container = this.elements.latestChanges;
        
        if (changes.length === 0) {
            container.innerHTML = '<div class="no-changes">No changes detected</div>';
        } else {
            const changesHtml = changes.map(change => {
                const changeClass = `change-type--${change.type}`;
                let details = '';

                switch (change.type) {
                    case 'added':
                        details = `<div class="change-details">New value: <span class="change-value change-value--new">${this.formatValue(change.newValue)}</span></div>`;
                        break;
                    case 'removed':
                        details = `<div class="change-details">Removed value: <span class="change-value change-value--old">${this.formatValue(change.oldValue)}</span></div>`;
                        break;
                    case 'modified':
                        details = `
                            <div class="change-details">
                                Old: <span class="change-value change-value--old">${this.formatValue(change.oldValue)}</span><br>
                                New: <span class="change-value change-value--new">${this.formatValue(change.newValue)}</span>
                            </div>
                        `;
                        break;
                }

                return `
                    <div class="change-item">
                        <span class="change-type ${changeClass}">${change.type}</span>
                        <div class="change-path">${change.path}</div>
                        ${details}
                    </div>
                `;
            }).join('');

            container.innerHTML = changesHtml;
        }
        
        this.elements.resultsSection.style.display = 'block';
    }

    displayHistory() {
        const container = this.elements.changeHistory;
        
        if (this.changeHistory.length === 0) {
            container.innerHTML = '<div class="no-changes">No change history yet</div>';
        } else {
            const historyHtml = this.changeHistory.map(entry => `
                <div class="history-item">
                    <div class="history-timestamp">${entry.timestamp.toLocaleString()}</div>
                    <div class="history-summary">
                        ${entry.summary}
                        <span class="history-changes-count">${entry.changeCount}</span>
                    </div>
                </div>
            `).join('');

            container.innerHTML = historyHtml;
        }
        
        this.elements.historySection.style.display = 'block';
    }

    formatValue(value) {
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        if (typeof value === 'string') return `"${value}"`;
        if (typeof value === 'object') {
            try {
                const jsonStr = JSON.stringify(value, null, 2);
                return jsonStr.length > 100 ? jsonStr.substring(0, 100) + '...' : jsonStr;
            } catch {
                return '[Object]';
            }
        }
        return String(value);
    }

    updateUI() {
        console.log('Updating UI - monitoring:', this.isMonitoring);
        
        // Update status
        if (this.isMonitoring) {
            this.elements.monitoringStatus.textContent = 'Monitoring Active';
            this.elements.monitoringStatus.className = 'status status--monitoring';
            this.elements.startBtn.disabled = true;
            this.elements.stopBtn.disabled = false;
            this.elements.apiUrl.disabled = true;
            this.elements.monitoringInterval.disabled = true;
        } else {
            this.elements.monitoringStatus.textContent = 'Stopped';
            this.elements.monitoringStatus.className = 'status status--stopped';
            this.elements.startBtn.disabled = false;
            this.elements.stopBtn.disabled = true;
            this.elements.apiUrl.disabled = false;
            this.elements.monitoringInterval.disabled = false;
        }

        // Update stats
        this.elements.lastCheck.textContent = this.lastCheckTime ? 
            this.lastCheckTime.toLocaleString() : 'Never';
        this.elements.totalChecks.textContent = this.totalChecks.toString();
        this.elements.changesCount.textContent = this.totalChanges.toString();

        // Update integration JSON
        this.updateIntegrationJson();
        
        console.log('UI updated successfully');
    }

    updateIntegrationJson() {
        const integrationStatus = {
            hasChanges: this.totalChanges > 0,
            lastChangeTime: this.lastChangeTime ? this.lastChangeTime.toISOString() : null,
            changeCount: this.totalChanges,
            summary: this.isMonitoring ? 
                (this.totalChanges > 0 ? 
                    `${this.totalChanges} changes detected in ${this.totalChecks} checks` : 
                    `No changes detected in ${this.totalChecks} checks`) :
                'No monitoring active',
            monitoringActive: this.isMonitoring,
            lastCheckTime: this.lastCheckTime ? this.lastCheckTime.toISOString() : null,
            apiUrl: this.isMonitoring ? this.currentUrl : null,
            intervalSeconds: this.intervalDuration
        };

        this.elements.integrationJson.textContent = JSON.stringify(integrationStatus, null, 2);
    }

    showError(message) {
        const errorHtml = `
            <div class="error-item">
                <span class="error-timestamp">${new Date().toLocaleString()}</span>
                ${message}
            </div>
        `;

        this.elements.errorDisplay.innerHTML = errorHtml + this.elements.errorDisplay.innerHTML;
        this.elements.errorSection.style.display = 'block';
    }

    hideError() {
        this.elements.errorSection.style.display = 'none';
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting API Change Tracker...');
    window.tracker = new APIChangeTracker();
});