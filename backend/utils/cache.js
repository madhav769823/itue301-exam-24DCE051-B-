const NodeCache = require('node-cache');
// One shared cache for the whole app. Entries expire after 60 seconds.
module.exports = new NodeCache({ stdTTL: 60 });
