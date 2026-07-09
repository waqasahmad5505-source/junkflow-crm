import fs from 'fs';
import https from 'https';
import http from 'http';

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const client = url.startsWith('https') ? https : http;
    client.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  fs.mkdirSync('./public/images', { recursive: true });
  try {
    await download('https://storage.googleapis.com/aistudio-v2-pre-prod-user-uploads/61b7e53a-c852-47dc-a42f-87003444005b/1800GOTJUNK.jpg', './public/images/hero.jpg');
    console.log('Downloaded hero.jpg');
    await download('https://storage.googleapis.com/aistudio-v2-pre-prod-user-uploads/c1f5ab2d-0b1e-4504-bd47-19e07802ad19/image_31.jpg', './public/images/cta.jpg');
    console.log('Downloaded cta.jpg');
  } catch(e) {
    console.error(e);
  }
}

main();
