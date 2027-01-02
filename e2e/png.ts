import { crc32, deflateSync } from 'node:zlib';

const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, checksum]);
};

// Square artwork in one color with a dark band along the bottom, since real covers are never flat
export const artworkPng = (color: number[], size = 32): Buffer => {
    const rows = Array.from({ length: size }, (_, y) => {
        const pixel = y < size * 0.8 ? color : color.map((value) => Math.round(value / 3));
        return Buffer.from([0, ...Array.from({ length: size }, () => pixel).flat()]);
    });
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header.set([8, 2], 8); // 8 bits per channel, RGB
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(Buffer.concat(rows))),
        chunk('IEND', Buffer.alloc(0)),
    ]);
};
