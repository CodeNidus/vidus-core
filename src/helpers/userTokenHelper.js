
/**
 * @typedef {Object} TokenData
 * @property {string} username - The username associated with the token
 * @property {string} token - The authentication token
 * @property {number} expired - Token expiration timestamp
 * @property {Object} [abilities] - Feature abilities map
 */

export default (options) => {

    const Helper = {
        webrtcToken: {
            username: null,
            token: null,
            expired: null,
            abilities: {},
        },

        _pendingRequest: null,
    };

    /**
     * Initializes the helper instance with provided options
     */
    Helper.setup = () => {
        return Helper;
    };

    /**
     * Decodes user token payload (base64url-encoded JSON).
     * @param {string} token
     * @returns {Object|null}
     */
    Helper.decodeJwtPayload = (token) => {
        if (typeof token !== 'string') return null;

        const parts = token.split('.');
        if (parts.length !== 3) return null;

        try {
            let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            while (base64.length % 4 !== 0) base64 += '=';

            const binary = atob(base64);

            // Reinterpret bytes as UTF-8
            const json = decodeURIComponent(
                binary.split('').map(c =>
                    '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
                ).join('')
            );

            return JSON.parse(json);
        } catch (e) {
            return null;
        }
    };

    /**
     * Extracts the expiry timestamp
     * @param {string} token
     * @returns {number|null}
     */
    Helper.getTokenExpiry = (token) => {
        const payload = Helper.decodeJwtPayload(token);
        if (!payload || typeof payload.exp !== 'number') return null;
        return payload.exp * 1000;
    };

    /**
     * Check user token is a valid, non-expired.
     * @returns {boolean}
     */
    Helper.isTokenValid = () => {
        const { token, expired } = Helper.webrtcToken;
        if (!token) return false;
        return typeof expired === 'number' && expired > Date.now();
    };

    /**
     * Retrieves a valid token, fetching a new one from the backend if
     * the token is missing or expired.
     * @param {Function} [next] - Callback function to receive the token
     * @param {Function} [error] - Error handler callback
     * @returns {Promise<string|void>} The token if no callback provided
     */
    Helper.getToken = async (next, error) => {
        try {
            if (!Helper.isTokenValid()) {
                await Helper.reGenerateToken();
            }

            if (typeof next === 'function') {
                return next(Helper.webrtcToken.token);
            }

            return Helper.webrtcToken.token;
        } catch (e) {
            if (options.configs.debug) {
                console.error('Failed to get webrtc token:', e);
            }

            if (typeof error === 'function') {
                return error(e);
            }

            throw e;
        }
    };

    /**
     * Forces generation of a new token regardless of current token state
     * @param {Function} [next] - Callback function to receive the token
     * @param {Function} [error] - Error handler callback
     * @returns {Promise<string|void>} The new token if no callback provided
     */
    Helper.forceGenerateToken = async (next, error = (e) => console.log(e)) => {
        try {
            await Helper.reGenerateToken({ force: true });

            if (typeof next === 'function') {
                return next(Helper.webrtcToken.token);
            }

            return Helper.webrtcToken.token;
        } catch (e) {
            if (options.configs.debug) {
                console.error('Failed to force generate token:', e);
            }

            if (typeof error === 'function') {
                return error(e);
            }

            throw e;
        }
    };

    /**
     * Regenerates the token by making an API request
     * @private
     * @returns {Promise<boolean>} True if token was successfully regenerated
     * @throws {Error} If token regeneration fails
     */
    Helper.reGenerateToken = async (opt = {}) => {
        if (Helper._pendingRequest && !opt.force) {
            return Helper._pendingRequest;
        }

        Helper._pendingRequest = (async () => {
            try {
                const requestOverride = options.overrides?.value?.helper?.userToken?.request || null;
                const baseUrl = requestOverride? '/' : options.configs.authorization.base_url;
                const apiClient = options.axios.getInstance(baseUrl);

                let responseData;

                if (requestOverride) {
                    responseData = await requestOverride(apiClient, options.configs);
                } else {
                    const authToken = options.configs.authorization.tokenProvider();

                    if (!authToken && options.configs.debug) {
                        console.log('No auth token found; the backend request will be unauthenticated.');
                    }

                    const authHeader = options.configs.authorization.headerBuilder
                        ? options.configs.authorization.headerBuilder(authToken)
                        : `Bearer ${authToken}`;

                    const response = await apiClient({
                        method: 'get',
                        url: options.configs.authorization.token_retrieve_url,
                        headers: { Authorization: authHeader }
                    });

                    responseData = options.configs.authorization.response_parser
                        ? options.configs.authorization.response_parser(response.data)
                        : response.data;
                }

                await Helper.setToken(responseData);
                return true;
            } finally {
                Helper._pendingRequest = null;
            }
        })();

        return Helper._pendingRequest;
    };

    /**
     * Removes the stored token from memory and localStorage
     */
    Helper.removeToken = () => {
        Helper.webrtcToken = {
            username: null,
            token: null,
            expired: null,
            abilities: {},
        };
    };

    /**
     * Sets a new token and stores it in localStorage
     * @param {TokenData} tokenData - The token data to store
     * @returns {Promise<boolean>} True if token was successfully set
     */
    Helper.setToken = async (tokenData) => {
        Helper.webrtcToken = {
            username: tokenData.username,
            token: tokenData.token,
            expired: Helper.getTokenExpiry(tokenData.token),
            abilities: tokenData.abilities
        }

        return true;
    };

    Helper.checkAbility = (name) => {
        return (Helper.webrtcToken.abilities.hasOwnProperty(name) &&
          Helper.webrtcToken.abilities[name] === true);
    }

    return Helper.setup();
};
