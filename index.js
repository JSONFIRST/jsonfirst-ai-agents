const https = require('https');

/**
 * JSONFIRST intent parser for AI agent pipelines.
 * The universal governance layer — use before any LLM agent executes an action.
 *
 * @param {string} text - Raw natural language input
 * @param {string} apiKey - Your JSONFIRST API key
 * @param {object} [options] - { mode: 'ANTI_CREDIT_WASTE_V2' | 'MAX_PERFORMANCE' | 'STRICT_PROTOCOL' }
 * @returns {Promise<object>} JDON structured intent
 */
function parseIntent(text, apiKey, options = {}) {
  const payload = JSON.stringify({
    text,
    mode: options.mode || 'ANTI_CREDIT_WASTE_V2'
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'jsonfirst.com',
      path: '/api/convert',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Invalid JSON from JSONFIRST')); }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Pre-execution guard for AI agents.
 * Returns true if the intent confidence meets the threshold.
 *
 * @param {object} jdon - JDON object from parseIntent
 * @param {number} [threshold=0.8] - Minimum confidence to allow execution
 * @returns {boolean}
 */
function canExecute(jdon, threshold = 0.8) {
  const confidence = jdon.jdons?.[0]?.confidence;
  return typeof confidence === 'number' && confidence >= threshold;
}

/**
 * Extract the primary action from a JDON object.
 * @param {object} jdon - JDON object from parseIntent
 * @returns {string} normalized action (e.g. "send", "create", "book")
 */
function getAction(jdon) {
  return jdon.jdons?.[0]?.action?.normalized || 'unknown';
}

module.exports = { parseIntent, canExecute, getAction };
