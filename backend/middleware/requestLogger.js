// Global logger: prints [METHOD] [PATH] [STATUS] [TIME ms] after the response is sent
module.exports = function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${Date.now() - start} ms]`);
  });
  next();
};
