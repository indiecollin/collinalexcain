import requests
import os
from ddgs import DDGS
from fastcore.all import *

def download_urls(urls, save_path):
    if not os.path.exists(save_path):
        os.makedirs(save_path)
    for i, url in enumerate(urls):
        try:            
            response = requests.get(url, stream=True)
            response.raise_for_status()  # Raise an exception for bad status codes (4xx or 5xx)
            filepath = f"{save_path}/{i}.jpg"
            with open(filepath, 'wb') as f:
                for chunk in response.iter_content(chunk_size=8192):
                    f.write(chunk)
            print(f"Successfully downloaded from {url}")
            
        except requests.exceptions.RequestException as e:
            print(f"Error downloading {url}: {e}")
        except Exception as e:
            print(f"An unexpected error occurred for {url}: {e}")
        
def search_images(term, max_images=10):
    print(f"Searching for '{term}'")
    with DDGS() as ddgs:        
        search_results = ddgs.images(query=term, max_results=max_images)               
        image_urls = []        
        for img in search_results:            
            image_urls.append(img['image'])                
        return L(image_urls)

bear_types = 'grizzly','black','teddy'
for o in bear_types:    
    urls = search_images(f"{o} bear", 50)    
    bear_folder = f"bears/{o}"    
    download_urls(urls, bear_folder)