import axios from 'axios';
import * as cheerio from 'cheerio';
import * as fs from 'node:fs/promises';
import { json2csv } from 'json-2-csv';
import path from 'node:path';

async function fetchPage(url){

    try {
        console.log("Fetching page...")

        const response = await axios.get(url);

        console.log(`Fetched ${url} Status: ${response.status}`);

        return response.data;

    } catch (error) {
        console.error(`Could not fetch ${url}:${error.message}`);
    }
}

async function scrapeData(url){

    try {
        console.log('Downloading webpage...');

        const html = await fetchPage(url);

        if (!html) {
            throw new Error("No HTML returned from fetch page.");
        }

        const $ = cheerio.load(html);
        
        const pageTitle = $('title').text().trim();
      
        const headings = [];
        $('h1').each((_, element) => {  

            headings.push($(element).text().trim() || "N/A");
        });

          if (headings.length === 0) {
            headings.push("N/A");
        };
        
        const links = [];
        $('a').each((_,element) => {

                links.push({
                text: $(element).text().trim() || "N/A",
                href: $(element).attr('href') || "N/A"
            });
            }
        );

        if (links.length === 0) {
            links.push({
                text: "N/A",
                href: "N/A"
            });
        }
        
         const scrapedData = {
            title: pageTitle,
            headings,
            links
        };
        
        console.log('Successfully scraped data!');

        return scrapedData;

    } catch (error) {
        console.error(`Could not scrape ${url}: ${error.message}`);
    }
}

async function saveData(url, outputPath){

    try{
        console.log("Saving data...");

        const file = await fs.readFile(outputPath, 'utf-8');
        const data = JSON.parse(file);

        if (!Array.isArray(data)) {
            throw new Error("Expected JSON data to be an array");
        }

        console.log("Successfully read file!");

        const scrapedSiteData = await scrapeData(url);

        if (!scrapedSiteData) {
            throw new Error("Scraping failed!");
        }

        data.push(scrapedSiteData);
        const savedData = JSON.stringify(data, null, 2);
        await fs.writeFile(outputPath, savedData, 'utf8');

        console.log("Successfully saved scraped data!");
    } catch (error) {
        console.error(`Could not save data to ${outputPath}: ${error.message}`);
    }
}

async function printData(url){

    try{
        console.log("Printing data...");

        const scrapedData = await scrapeData(url);
        console.log(scrapedData);
        console.log("Successfully printed data!");

    } catch (error) {
        console.error(`Could not print data to console: ${error.message}`);
    }
}

async function viewData(outputPath, index){
    try{
        const file = await fs.readFile(outputPath, 'utf-8');
        const data = JSON.parse(file);

    if (!Array.isArray(data)) {
        throw new Error("Expected JSON data to be an array");
    }
        
       if (!data[index]) {
            console.log("invalid index number");
            return;
       }
        
        const found = data[index];
        console.log(found);
        console.log("Successfully viewed data!");

    } catch (error) {
        console.error(`Could not view data: ${error.message}`);
    }
}

async function deleteData(outputPath, index) {
    try{
        const file = await fs.readFile(outputPath, 'utf-8');
        const data = JSON.parse(file);

        if (!Array.isArray(data)) {
            throw new Error("Expected JSON data to be an array");
        }

        if (data[index] === undefined) {
            console.log("invalid index number");
            return;
       }

        data.splice(index, 1);
        const update = JSON.stringify(data, null, 2);
        await fs.writeFile(outputPath, update, 'utf-8');
        console.log(`Successfully deleted data from ${outputPath}`);
       
    }
    catch (error) {
        console.error(`Could not delete data from ${outputPath}: ${error.message}`);
    }
}

async function searchData(outputPath, searchTerm) {
    try {  
        const file = await fs.readFile(outputPath, 'utf-8');
        const data = JSON.parse(file);

        if (!Array.isArray(data)) {
            throw new Error("Expected JSON data to be an array");
        }

        console.log(`Searching ${outputPath}...`);

       const term = searchTerm.toLowerCase();
       const results = data.filter(item => item.title?.toLowerCase().includes(term));

        if (results.length > 0) {
            console.log(results);
            console.log(`Showing results for "${searchTerm}"`);
        } else {
            console.log(`Could not find any data matching "${searchTerm}"`);
        }
        
        return results;
    } catch (error) {
        console.error(`Could not search data from ${outputPath}: ${error.message}`);
    }
}

async function downloadData(dataFile) {
    try{
        const file = await fs.readFile(dataFile, 'utf8');
        const data = JSON.parse(file);

        if(!Array.isArray(data)) {
            throw new Error("Expected JSON data to be an array");
        }

        if (data.length === 0) {
            console.log("No data to export");
            return;
        }

        const flattened = data.map(item => ({
            title: item.title,
            headings: item.headings?.join(' | ') ?? '',
            links: item.links?.map(link => `${link.text} (${link.href})`).join(' | ') ?? ''
        }));

        const csvString = await json2csv(flattened);
        const outputName = path.basename(dataFile, '.json') + '.csv';
        console.log(outputName);
        await fs.writeFile(outputName, csvString, 'utf8');

        console.log(`Success! CSV saved to ${outputName}`);
    } catch (error) {
        console.error(`Could not download JSON data from ${dataFile}, ${error.message}`);
    }
}

const command = process.argv[2];
const arg1 = process.argv[3];
const arg2 = process.argv[4];

if (!command) {
    console.log("Please enter a command");
} else {

switch (command) {
    case "scrape":
        if (!arg1) {
            console.log("Please enter a url!");
        } else {
            printData(arg1);
        }
        break;

    case "save":
        if(!arg1 || !arg2) {
            console.log("Please enter either a url and a file path");
        } else {
            saveData(arg1, arg2);
        }
        break;

    case "view":
        if(!arg1 || !arg2) {
            console.log("Please enter a file path and an index number");
        } else {
            viewData(arg1, arg2 -1);
        }
        break;

    case "delete":
        if (!arg1 || !arg2) {
            console.log("Please enter a file path and an index number");
        } else {
            deleteData(arg1, arg2 - 1);
        }
        break;

    case "search":
        if (!arg1 || !arg2) {
            console.log("Please enter either a file path and a search term");
        } else {
            searchData(arg1, arg2);
        }
        break;

    case "download":
        if (!arg1) {
            console.log("Please enter a data file you would like to download data from");
        } else {
            downloadData(arg1);
        }

    default:
        console.log(`Unknown command: ${command}`);
  }
}