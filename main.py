from PIL import Image

def make_ascii(image_path="angel.jpg", width=100):
    img = Image.open(image_path).convert("L")
    CHARS = "@%#*+=-."
    height = int(img.height / img.width * width * 0.55)
    img = img.resize((width, height))

    art = ""
    for y in range(height):
        for x in range(width):
            pixel = img.getpixel((x, y))
            art += CHARS[pixel * len(CHARS) // 256]
        art += "\n"
    return art

if __name__ == "__main__":        
    art = make_ascii()
    with open("portrait.txt", "w", encoding="utf-8") as f:
        f.write(art)
    print(art)
    print("Saved as portrait.txt")    