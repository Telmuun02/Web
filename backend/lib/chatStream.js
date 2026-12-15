async function streamReply(res, run, onError) {
  var started = false;
  function write(chunk) {
    if (!started) res.status(200).set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' });
    started = true;
    res.write(chunk);
  }

  try {
    return await run(write);
  } catch (err) {
    onError(err);
    if (!started) res.status(503).json({ error: 'Туслах түр ажиллахгүй байна. Дараа дахин оролдоно уу' });
    else res.end('\n\n(Хариулт тасарлаа. Дахин оролдоно уу)');
    return null;
  }
}

module.exports = { streamReply };
