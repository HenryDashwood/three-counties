"""Read the two Survex v8 inputs used by this model, retaining survey dates."""

import struct
from datetime import date, timedelta

dates = []
legs = []
ent = {}
stations = {}
for file in ("easegill.3d", "marblestepsandleckfell.3d"):
    day = 0
    f = open(file, "rb")
    for _ in range(4):
        f.readline()
    f.read(1)
    s = b""

    def n():
        x = f.read(1)[0]
        return x if x < 255 else int.from_bytes(f.read(4), "little")

    def pos():
        x, y, z = struct.unpack("<iii", f.read(12))
        return (x / 100 - 367000, y / 100 - 479000, z / 100)

    while b := f.read(1):
        c = b[0]
        if c < 5:
            style = c
        elif c == 15:
            p = pos()
        elif c < 48:
            raw = f.read({16: 0, 17: 2, 18: 3, 19: 4, 31: 20}[c])
            if c != 31:
                day = int.from_bytes(raw[:2], "little")
                if c == 18:
                    day += raw[2] + 1
                if c == 19:
                    day = int.from_bytes(raw[2:], "little")
        else:
            if not 96 <= c < 128:
                t = f.read(1)[0]
                d, a = (t >> 4, t % 16) if t else (n(), n())
                s = s[: len(s) - d] + f.read(a)
            name = s.decode("latin1").partition(".")[2]
            if c < 64:
                f.read(16 if c & 2 else 8)
            elif c < 128:
                q = pos()
                if not c & 5 and style != 4:
                    legs.append((name, p, q, c & 2))
                    dates.append(
                        (date(1900, 1, 1) + timedelta(days=day)).year if day else 0
                    )
                p = q
            else:
                q = pos()
                stations[name] = q
                if c & 4:
                    ent[name] = q

    f.close()
