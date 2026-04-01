module.exports = function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).json({
    status: 'ok',
    deployment: 'vercel',
    webClient: {
      mode: 'static',
    },
  });
};
