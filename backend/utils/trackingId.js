// SP + timestamp + 4 random digits, e.g. SP17653210987651234
module.exports = function generateTrackingId() {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${random}`;
};
