class ActionStatusBar {
    constructor(core) {
        this.core = core;
        this._statusItems = new Map();
        this._listeners = [];
    }

    /**
     * Register a status item for a specific action
     * @param {string} actionName - The action name this status belongs to
     * @param {Object} item - Status item configuration
     * @param {string} item.id - Unique identifier (optional, auto-generated if not provided)
     * @param {number} item.priority - Lower = higher priority (1-100)
     * @param {string} item.type - 'badge' | 'button' | 'separator'
     * @param {string} item.label - Display text
     * @param {string} item.color - 'green' | 'red' | 'blue' | 'yellow' | 'gray' | 'purple'
     * @param {boolean} item.visible - Whether to show
     * @param {Function} item.action - Click handler
     * @param {string} item.tooltip - Tooltip text
     * @param {string|number} item.badgeCount - Optional count badge
     * @returns {string} The item ID
     */
    registerStatusItem(actionName, item) {
        // Validate actionName
        if (!actionName || typeof actionName !== 'string') {
            throw new Error('Action name is required and must be a string');
        }

        // Generate ID if not provided
        const id = item.id || `${actionName}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

        // Check for duplicate ID
        if (this._statusItems.has(id)) {
            throw new Error(`Status item with ID "${id}" already exists`);
        }

        const newItem = {
            ...item,
            id,
            actionName, // Store action name reference
            registeredAt: Date.now()
        };

        // Store the item
        this._statusItems.set(id, newItem);

        this._notifyListeners('register', { actionName, item: newItem });

        return id;
    }

    /**
     * Unregister a status item by ID
     * @param {string} id - Item ID to remove
     * @returns {boolean} Success
     */
    unregisterStatusItem(id) {
        const item = this._statusItems.get(id);
        if (!item) return false;

        const actionName = item.actionName;
        const deleted = this._statusItems.delete(id);

        if (deleted) {
            this._notifyListeners('unregister', { id, actionName });
        }

        return deleted;
    }

    /**
     * Update a status item
     * @param {string} id - Item ID
     * @param {Object} updates - Properties to update
     * @returns {boolean} Success
     */
    updateStatusItem(id, updates) {
        const item = this._statusItems.get(id);
        if (!item) return false;

        // Prevent changing actionName via update
        if (updates.actionName) {
            delete updates.actionName;
        }

        Object.assign(item, updates);
        this._notifyListeners('update', { id, updates, item });
        return true;
    }

    /**
     * Get a status item by ID
     * @param {string} id - Item ID
     * @returns {Object|null} Status item
     */
    getStatusItem(id) {
        return this._statusItems.get(id) || null;
    }

    /**
     * Get all status items sorted by priority
     * @param {boolean} filterVisible - Only return visible items
     * @returns {Array} Sorted status items
     */
    getStatusItems(filterVisible = true) {
        const items = Array.from(this._statusItems.values());

        if (filterVisible) {
            return items
                .filter(item => item.visible !== false)
                .sort((a, b) => (a.priority || 50) - (b.priority || 50));
        }

        return items.sort((a, b) => (a.priority || 50) - (b.priority || 50));
    }

    /**
     * Get status items by action name
     * @param {string} actionName - The action name to filter by
     * @param {boolean} filterVisible - Only return visible items
     * @returns {Array} Array of status items for the action
     */
    getStatusItemsByAction(actionName, filterVisible = true) {
        const items = Array.from(this._statusItems.values())
            .filter(item => item.actionName === actionName);

        if (filterVisible) {
            return items
                .filter(item => item.visible !== false)
                .sort((a, b) => (a.priority || 50) - (b.priority || 50));
        }

        return items.sort((a, b) => (a.priority || 50) - (b.priority || 50));
    }

    /**
     * Clear all status items for a specific action
     * @param {string} actionName - The action name to clear
     * @returns {number} Number of items cleared
     */
    clearStatusItemsByAction(actionName) {
        const itemsToRemove = [];

        // Find all items with the matching action name
        for (const [id, item] of this._statusItems) {
            if (item.actionName === actionName) {
                itemsToRemove.push(id);
            }
        }

        // Remove each item
        itemsToRemove.forEach(id => {
            this._statusItems.delete(id);
        });

        if (itemsToRemove.length > 0) {
            this._notifyListeners('clear', { actionName, count: itemsToRemove.length });
        }

        return itemsToRemove.length;
    }

    /**
     * Clear all status items
     * @param {string} actionName - Optional: only clear specific action
     * @returns {number} Number of items cleared
     */
    clearStatusItems(actionName = null) {
        if (actionName) {
            return this.clearStatusItemsByAction(actionName);
        }

        const count = this._statusItems.size;
        this._statusItems.clear();
        this._notifyListeners('clear', { count });
        return count;
    }

    /**
     * Listen to status bar changes
     * @param {Function} callback - Called on any change
     * @param {string} actionName - Optional: only listen to changes for specific action
     * @returns {Function} Unsubscribe function
     */
    onStatusChange(callback, actionName = null) {
        const wrappedCallback = (data) => {
            // If actionName is specified, filter events
            if (actionName) {
                const eventAction = data.data?.actionName || data.data?.item?.actionName;
                if (eventAction && eventAction !== actionName) {
                    return;
                }
                // Also filter clear events
                if (data.event === 'clear' && data.data?.actionName && data.data.actionName !== actionName) {
                    return;
                }
            }
            callback(data);
        };

        this._listeners.push({ callback: wrappedCallback, actionName });

        return () => {
            const index = this._listeners.findIndex(
                listener => listener.callback === wrappedCallback && listener.actionName === actionName
            );
            if (index > -1) {
                this._listeners.splice(index, 1);
            }
        };
    }

    /**
     * Notify all listeners of changes
     * @private
     */
    _notifyListeners(event, data) {
        const payload = { event, data, items: this.getStatusItems() };
        this._listeners.forEach(listener => {
            try {
                listener.callback(payload);
            } catch (e) {
                console.error('Status bar listener error:', e);
            }
        });
    }

    /**
     * Get all action names that have status items
     * @returns {Array} Array of action names
     */
    getActionNames() {
        const actionNames = new Set();
        for (const item of this._statusItems.values()) {
            if (item.actionName) {
                actionNames.add(item.actionName);
            }
        }
        return Array.from(actionNames);
    }

    /**
     * Check if an action has any status items
     * @param {string} actionName - The action name to check
     * @returns {boolean} True if action has status items
     */
    hasActionItems(actionName) {
        for (const item of this._statusItems.values()) {
            if (item.actionName === actionName) {
                return true;
            }
        }
        return false;
    }

    /**
     * Get count of status items for an action
     * @param {string} actionName - The action name
     * @returns {number} Number of items
     */
    getActionItemCount(actionName) {
        let count = 0;
        for (const item of this._statusItems.values()) {
            if (item.actionName === actionName) {
                count++;
            }
        }
        return count;
    }
}

export default ActionStatusBar;