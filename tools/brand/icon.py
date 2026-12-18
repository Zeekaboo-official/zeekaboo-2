def icon(bg='#2443D6', sclera='#FFFFFF', pupil='#141A3A', edge='#FFC93C', glint='#FFFFFF', size=512):
    # two eyes (tall ovals like the wordmark's counters) peeking over a rounded edge
    eyes = ''
    for cx in (186, 326):
        eyes += f'<ellipse cx="{cx}" cy="250" rx="64" ry="92" fill="{sclera}"/>'
        eyes += f'<clipPath id="e{cx}"><ellipse cx="{cx}" cy="250" rx="64" ry="92"/></clipPath><g clip-path="url(#e{cx})"><circle cx="{cx+22}" cy="222" r="44" fill="{pupil}"/><circle cx="{cx+36}" cy="208" r="12" fill="{glint}"/></g>'
    edgep = f'<path d="M-20 392 C 120 336, 392 336, 532 392 L 532 532 L -20 532 Z" fill="{edge}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Zeekaboo"><title>Zeekaboo</title><defs><clipPath id="sq"><rect width="512" height="512" rx="120"/></clipPath></defs><g clip-path="url(#sq)"><rect width="512" height="512" fill="{bg}"/>{eyes}{edgep}</g></svg>'
