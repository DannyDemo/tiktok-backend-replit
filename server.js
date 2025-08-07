
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const axios = require('axios');

const app = express();
const upload = multer({ dest: 'uploads/' });
const accessToken = process.env.ACCESS_TOKEN || null;

app.post('/upload', upload.single('data'), async (req, res) => {
  const { caption, hashtag } = req.body;
  const videoPath = req.file.path;

  if (!accessToken) {
    console.log('DEV MODE: Simulating TikTok upload');
    fs.unlinkSync(videoPath);
    return res.status(200).json({ message: 'Upload simulated for dev mode (no access token)' });
  }

  try {
    const initRes = await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/video/init/',
      {},
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const { upload_url, video_id } = initRes.data.data;

    const videoData = fs.readFileSync(videoPath);
    await axios.put(upload_url, videoData, {
      headers: { 'Content-Type': 'application/octet-stream' }
    });

    await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/video/complete/',
      {
        video_id,
        text: `${caption} ${hashtag}`
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    fs.unlinkSync(videoPath);
    res.status(200).json({ message: 'Video uploaded to TikTok (Inbox)' });
  } catch (error) {
    console.error('TikTok upload error:', error.response?.data || error.message);
    fs.unlinkSync(videoPath);
    res.status(500).json({ error: 'TikTok upload failed', details: error.message });
  }
});

app.listen(3000, () => {
  console.log('Backend running on http://localhost:3000');
});
