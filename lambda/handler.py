import json
import boto3
import uuid

transcribe = boto3.client('transcribe')
translate = boto3.client('translate')
s3 = boto3.client('s3')

AUDIO_BUCKET = "my-unique-chatbot-bucket-001-audio"  # Hardcoded for now

def lambda_handler(event, context):
    try:
        body = json.loads(event.get('body') or '{}')
        action = body.get('action', 'chat')
        if action == 'chat':
            msg = body.get('message', '')
            reply = f"You said: {msg}"
            return json.dumps({"reply": reply})
        elif action == 'transcribe':
            s3_key = body.get('s3_key')
            job_name = f"transcribe-{uuid.uuid4()}"
            transcribe.start_transcription_job(
                TranscriptionJobName=job_name,
                Media={'MediaFileUri': f's3://{AUDIO_BUCKET}/{s3_key}'},
                MediaFormat='wav',  # Assume wav
                LanguageCode='en-US',
                OutputBucketName=AUDIO_BUCKET
            )
            return json.dumps({"job_name": job_name})
        elif action == 'get_transcribe':
            job_name = body.get('job_name')
            response = transcribe.get_transcription_job(TranscriptionJobName=job_name)
            status = response['TranscriptionJob']['TranscriptionJobStatus']
            if status == 'COMPLETED':
                # Download transcript from S3
                transcript_obj = s3.get_object(Bucket=AUDIO_BUCKET, Key=f'{job_name}.json')
                transcript_data = json.loads(transcript_obj['Body'].read().decode('utf-8'))
                text = transcript_data['results']['transcripts'][0]['transcript']
                return json.dumps({"status": status, "text": text})
            else:
                return json.dumps({"status": status})
        elif action == 'translate':
            text = body.get('text', '').strip()
            if not text:
                return json.dumps({"error": "Text is empty"})
            source = body.get('source', 'en')
            target = body.get('target', 'es')
            result = translate.translate_text(
                Text=text,
                SourceLanguageCode=source,
                TargetLanguageCode=target
            )
            translated = result['TranslatedText']
            return json.dumps({"translated": translated})
        else:
            return json.dumps({"error": "Invalid action"})
    except Exception as e:
        return json.dumps({"error": str(e)})
