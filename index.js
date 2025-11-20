import fs from 'fs';
import genres from './genres.js';
import countries from './countries.js';
const twitchSecret = '0aua9rdpij5dd7iebgbl4me8syybob';
const twitchClient = 'yepfiucp8331o4vrwzrynttgrtipo8';
const token = 'hog8dnva5kif4vjki7ot8bcydddfjl';
const gamesURL = 'https://api.igdb.com/v4/games';
const involvedCompaniesURL = 'https://api.igdb.com/v4/involved_companies';
const companiesURL = 'https://api.igdb.com/v4/companies';
const screenshotsURL = 'https://api.igdb.com/v4/screenshots'
const gamesPath = 'games.json';

const offset = 306;
const limit = 8;
const gamesBody = `fields name,first_release_date,genres, involved_companies,screenshots;limit ${limit};offset ${offset};`;

const sanitizeImgURL = (url) => {
    return 'https:' + url.replace('t_thumb', 't_screenshot_huge');
}

const delay = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
}

const gamesResponse = await fetch(gamesURL, {
    method: 'POST',
    headers:{
        'Content-Type': 'application/json',
        'Client-ID': twitchClient,
        'Authorization': `Bearer ${token}`
    },
    body: gamesBody
})

//filter out games with no screenshots, company, genres
let gamesData = await gamesResponse.json();
gamesData = gamesData.filter(game => {
    return game.screenshots?.length && game.genres?.length && game.involved_companies?.length && game.first_release_date;
});

const addlDataPromises = gamesData.map(async (game) => {
    const screenshotPromises = game.screenshots.slice(0,5).map(ss =>{
        return fetch(screenshotsURL,{
            method: 'POST',
            headers:{
                'Content-Type': 'application/json',
                'Client-ID': twitchClient,
                'Authorization': `Bearer ${token}`
            },
            body: `fields *; where id = ${ss};`
        });
    });    
    const screenshotResponses = await Promise.all(screenshotPromises);
    const screenshotData = await Promise.all(screenshotResponses.map(async res => {
        return res.json();
    }));
    if(!screenshotData.length){
        return;
    }
    const involvedCompanyPromises = game.involved_companies.map(ic => {
        return fetch(involvedCompaniesURL,{
            method: 'POST',
            headers:{
                'Content-Type': 'application/json',
                'Client-ID': twitchClient,
                'Authorization': `Bearer ${token}`
            },
            body: `fields *; where id = ${ic};`
        });
    });    
    const involvedCompaniesResponses = await Promise.all(involvedCompanyPromises);    
    const involvedCompaniesData = await Promise.all(involvedCompaniesResponses.map(async res => {
        return res.json();
    }));
    const companyPromises = involvedCompaniesData.map(icRes => {
        const companyId = icRes[0].company;        
        return fetch(companiesURL, {
            method: 'POST',
            headers:{
                'Content-Type': 'application/json',
                'Client-ID': twitchClient,
                'Authorization': `Bearer ${token}`
            },
            body: `fields *; where id = ${companyId};`
        })
    })    
    const companiesResponses = await Promise.all(companyPromises);            
    const companiesData = await Promise.all(companiesResponses.map(async res => {
        return res.json();
    }));

    console.log(game.name)

    return {
        id: game.id,
        name: game.name,
        date: game.first_release_date,
        genres: game.genres,
        countries: companiesData.map(c=> c[0].country),
        screenshots: screenshotData.map(ss=> ss[0].url)
    } ;
});

const allGamesData = await Promise.all(addlDataPromises);

const gameRecords = allGamesData.filter(gr=>gr).map(gr => ({
        id: gr.id,
        name: gr.name,
        date: gr.date,
        countries: gr.countries.filter(c=>c).map(c=> countries[c]),
        genres: gr.genres.map(g=>genres[g]),
        screenshots: gr.screenshots.map(ss=>sanitizeImgURL(ss)),        
    })
);

// fs.writeFile('games.json', JSON.stringify(gameRecords, null, 2), (err) => {
//     if (err) { console.error('Error writing file:', err)} 
//     else { console.log('Array successfully written to games.json')}
// });

// Check if file exists
fs.access(gamesPath, fs.constants.F_OK, (err) => {
    let dataToWrite = '';

    if (err) {
        // If the file doesn't exist, initialize with an empty JSON object
        dataToWrite = JSON.stringify({ table: [] }, null, 2);
    } else {
        // Read the existing file and append new data
        const fileContent = fs.readFileSync(gamesPath, 'utf8');
        let obj = JSON.parse(fileContent);  
        gameRecords.forEach(gr => {
            obj.push(gr);
        })      
        

        dataToWrite = JSON.stringify(obj, null, 2);
    }

    fs.writeFile(gamesPath, dataToWrite, (err) => {
        if (err) console.error("Error writing file:", err);
    });
});
