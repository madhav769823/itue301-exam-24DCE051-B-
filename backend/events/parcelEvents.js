const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// Single shared instance - every file that requires this gets the same object
module.exports = new ParcelEvents();
