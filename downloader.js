import fs from 'fs';
import fsPromises from 'fs/promises';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';

const streamPipeline = promisify(pipeline);

const gamesPath = 'games.json';

const fileContent = fs.readFileSync(gamesPath, 'utf8');

let gameRecords = JSON.parse(fileContent);  

gameRecords.forEach(async (gr,index) => {
    const gameFolder = `./games/${gr.id}`;
    await fsPromises.mkdir(gameFolder, { recursive: true });
    console.log(`/${gr.id} folder created successfully!`);
    const screenshotPromises = gr.screenshots.map(url => {
        return fetch(url);
    });
    const screenshotResponses = await Promise.all(screenshotPromises);
    const screenshotData = await Promise.all(screenshotResponses.map(async res => {
        return res.body;
    }));

    screenshotData.forEach(async (ssd, i, arr) => {
        await streamPipeline(ssd, createWriteStream(`./games/${gr.id}/${i+1}.jpg`));
        console.log(`Image downloaded and saved to: ./games/${gr.id}`);
        if(i == arr.length-1){
            console.log('INDEX: '+ index);
        }
    });

    fs.writeFile(`./games/${gr.id}/info.json`, JSON.stringify(gr, null, 2), (err) => {
        if (err) { console.error('Error writing file:', err)} 
        else { console.log(`Array successfully written to ./games/${gr.id}/info.json`)}
    });
})

