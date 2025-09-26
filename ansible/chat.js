const API_URL = "https://fa2u43bqu0.execute-api.us-east-1.amazonaws.com/default/chat";

async function sendMessage(text) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({message: text})
  });
  return await res.json();
}

document.getElementById('sendBtn').addEventListener('click', async () => {
  const input = document.getElementById('message').value;
  const data = await sendMessage(input);
  document.getElementById('chat').innerHTML += `<p><b>You:</b> ${input}</p><p><b>Bot:</b> ${data.reply}</p>`;
});
