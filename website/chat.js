const API_URL = "https://1sibhgbx7i.execute-api.us-east-1.amazonaws.com/chat";
const AUDIO_BUCKET = "my-unique-chatbot-bucket-001-audio";

let mediaRecorder;
let audioChunks = [];

async function callAPI(action, body) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({action, ...body})
  });
  return await res.json();
}

document.getElementById('recordBtn').addEventListener('click', async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Audio recording is not supported in this browser or requires HTTPS. Please use a modern browser over HTTPS.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    mediaRecorder.ondataavailable = event => audioChunks.push(event.data);
    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
      const s3Key = `audio-${Date.now()}.wav`;
      // Upload to S3
      await fetch(`https://${AUDIO_BUCKET}.s3.amazonaws.com/${s3Key}`, {
        method: 'PUT',
        body: audioBlob,
        headers: {
          'Content-Type': 'audio/wav'
        }
      });
      // Start transcribe
      const data = await callAPI('transcribe', { s3_key: s3Key });
      const jobName = data.job_name;
      document.getElementById('transcribeStatus').innerText = 'Transcribing...';
      // Poll for result
      const poll = async () => {
        const result = await callAPI('get_transcribe', { job_name: jobName });
        if (result.status === 'COMPLETED') {
          document.getElementById('transcribedText').value = result.text;
          document.getElementById('transcribeStatus').innerText = 'Done';
        } else if (result.status === 'IN_PROGRESS') {
          setTimeout(poll, 5000);
        } else {
          document.getElementById('transcribeStatus').innerText = 'Failed';
        }
      };
      poll();
    };
    mediaRecorder.start();
    document.getElementById('recordBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
  } catch (e) {
    alert('Error accessing microphone: ' + e.message);
  }
});

document.getElementById('stopBtn').addEventListener('click', () => {
  mediaRecorder.stop();
  document.getElementById('recordBtn').disabled = false;
  document.getElementById('stopBtn').disabled = true;
});

document.getElementById('translateBtn').addEventListener('click', async () => {
  const text = document.getElementById('translateInput').value || document.getElementById('transcribedText').value;
  if (!text) {
    alert('Please enter text to translate');
    return;
  }
  try {
    const target = document.getElementById('targetLang').value;
    const data = await callAPI('translate', { text, source: 'en', target });
    if (data.error) {
      document.getElementById('translatedText').value = 'Error: ' + data.error;
    } else {
      document.getElementById('translatedText').value = data.translated;
    }
  } catch (e) {
    console.error(e);
    document.getElementById('translatedText').value = 'Error: ' + e.message;
  }
});
