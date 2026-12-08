// authorize('agent') -> only agents pass; others get 403
module.exports = function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to do this' });
    }
    next();
  };
};
