"""Export the two supplied artworks without opening desktop windows."""
import os
from pathlib import Path
os.environ['SDL_VIDEODRIVER'] = os.environ['SDL_AUDIODRIVER'] = 'dummy'

import pygame
import lily_bouquet
import love_heart

def main():
    pygame.init()
    pygame.display.set_mode((1, 1), pygame.HIDDEN)
    try:
        for group, (_, names) in love_heart.FONTS.items():
            if not pygame.font.match_font(names):
                raise RuntimeError(f'Install a font for {group}: {names}')
        for art in (lily_bouquet, love_heart):
            path = Path(__file__).resolve().parents[1] / 'assets' / (art.__name__ + '.png')
            pygame.image.save(art.Painter(art.WIDTH, art.HEIGHT).draw(), str(path))
            print(path)
    finally:
        pygame.quit()

if __name__ == '__main__':
    main()
