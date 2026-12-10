/**
 * Voices chosen for children's stories, per app language (first = the studio's default).
 * Picked from the ElevenLabs Voice Library (free-plan voices; kids / storyteller / cartoon,
 * by fit and by how widely they are used). ElevenLabs reads with a Voice Library voice id directly,
 * so they need not be added to the account. Regenerate from public/voices if the library changes.
 */
export interface RecommendedVoice {
    id: string;
    name: string;
    lang: string;
    gender?: string;
    age?: string;
    preview?: string;
    /** The studio's default voice for this language. */
    default: boolean;
}

export const RECOMMENDED_VOICES: RecommendedVoice[] = [
    {
        "id": "CNKl99QEbWm8RQ4D8GfC",
        "name": "Chutki - Cute Young Kids Storyteller",
        "lang": "hi",
        "gender": "female",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/ed9b05e6324c457685490352e9a1ec90/voices/CNKl99QEbWm8RQ4D8GfC/GI7h6itewth46gFxMcxV.mp3",
        "default": true
    },
    {
        "id": "psk8YLODv4ETdKheNwwz",
        "name": "Gappu – Kids Cartoon Character Voice",
        "lang": "hi",
        "gender": "male",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/ed9b05e6324c457685490352e9a1ec90/voices/psk8YLODv4ETdKheNwwz/WC98XZ7HHa1Gem8Daf3k.mp3",
        "default": false
    },
    {
        "id": "Sm1seazb4gs7RSlUVw7c",
        "name": "Anika - Animated, Friendly and Engaging",
        "lang": "hi",
        "gender": "female",
        "age": "young",
        "preview": "https://api.us.elevenlabs.io/v1/voices/Sm1seazb4gs7RSlUVw7c/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ3b3Jrc3BhY2VfaWQiOiI1MTRkOTRlOTI0MWM0OGU4Yjc5MDUzNzU3MjljNDM2ZiIsImZpbGVuYW1lIjoibVE3OWdMQ0x6dUZJTUxodDFoWVgubXAzIiwidGltZXN0YW1wIjoxNzk2NjUyMDAwMDAwMDAwfQ%3D%3D",
        "default": false
    },
    {
        "id": "XJ2fW4ybq7HouelYYGcL",
        "name": "Cherry Twinkle - Bubbly and Sweet",
        "lang": "en",
        "gender": "female",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/user/VmmN7WWjt4PCPQ4mCfKlo3iIzmu2/voices/XJ2fW4ybq7HouelYYGcL/rGK5UpxA8UY19dArqv2o.mp3",
        "default": true
    },
    {
        "id": "1C5CusbygKaJF7SwzOI0",
        "name": "Maya June - Bedtime Comfort",
        "lang": "en",
        "gender": "female",
        "age": "middle aged",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/69f9e625046448fd8551a9a4e2d85d43/voices/1C5CusbygKaJF7SwzOI0/UJfIhlWdbK5SG7mT2Y4O.mp3",
        "default": false
    },
    {
        "id": "ocZQ262SsZb9RIxcQBOj",
        "name": "Lulu Lolipop - High-Pitched and Bubbly",
        "lang": "en",
        "gender": "female",
        "age": "young",
        "preview": "https://api.us.elevenlabs.io/v1/voices/ocZQ262SsZb9RIxcQBOj/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ1c2VyX2lkIjoiVm1tTjdXV2p0NFBDUFE0bUNmS2xvM2lJem11MiIsImZpbGVuYW1lIjoicUVnTlRpcFl6N0JnOXQxS3pYRk8ubXAzIiwidGltZXN0YW1wIjoxNzk2NjUyMDAwMDAwMDAwfQ%3D%3D",
        "default": false
    },
    {
        "id": "U9tZtg3uJtVgXPkvosWR",
        "name": "Kate - Playful Latina Storyteller",
        "lang": "es",
        "gender": "female",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/eea6d757febd4e59821a7303fc5c6780/voices/U9tZtg3uJtVgXPkvosWR/7lXe7SVLlgP8gUWa0x3j.mp3",
        "default": true
    },
    {
        "id": "CPv3Zr3CQCqE4ZzuCgBP",
        "name": "Lulu - Adorable, Bright & Playful",
        "lang": "es",
        "gender": "neutral",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/6ae22229ada1454a8c8aa36d42782340/voices/CPv3Zr3CQCqE4ZzuCgBP/NKYvkoUwRb6NUq7xddwm.mp3",
        "default": false
    },
    {
        "id": "mQS95w8LbLFsF6QihxDH",
        "name": "Dave - Apologistic, Gentle and Quiet",
        "lang": "fr",
        "gender": "male",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/custom/voices/mQS95w8LbLFsF6QihxDH/x23oMsnq9Nnpod5Nkyx2.mp3",
        "default": true
    },
    {
        "id": "4TfTGcPwoefWe878B0rm",
        "name": "Troy - Cartoon Hero",
        "lang": "fr",
        "gender": "male",
        "age": "middle_aged",
        "preview": "https://api.us.elevenlabs.io/v1/voices/4TfTGcPwoefWe878B0rm/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ1c2VyX2lkIjoiSXNPek1BMENUQ2VvRUhOMVZ2cVhaSHVaMElaMiIsImZpbGVuYW1lIjoiYTBuRmdwVHhwQ0JkYUFneWJGYjEubXAzIiwidGltZXN0YW1wIjoxNzk2NjUyMDAwMDAwMDAwfQ%3D%3D",
        "default": false
    },
    {
        "id": "7Nj1UduP6iY6hWpEDibS",
        "name": "Bibi Blume -  Warm and Soft",
        "lang": "de",
        "gender": "neutral",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/user/3lo08Nk2jePsNGtAAbaA5NbrnXn1/voices/7Nj1UduP6iY6hWpEDibS/BTEk1CcDjCGsGGJBSN65.mp3",
        "default": true
    },
    {
        "id": "VD1if7jDVYtAKs4P0FIY",
        "name": "Milly Maple - Cool and Bright",
        "lang": "de",
        "gender": "female",
        "age": "young",
        "preview": "https://api.us.elevenlabs.io/v1/voices/VD1if7jDVYtAKs4P0FIY/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ1c2VyX2lkIjoiZ1ppUEo0WHZQeWFuazRtNmFTWEdjQVNrWGwxMiIsImZpbGVuYW1lIjoidXY0eWFhd3pqM05hU1dLUGt1bXgubXAzIiwidGltZXN0YW1wIjoxNzk2NjUyMDAwMDAwMDAwfQ%3D%3D",
        "default": false
    },
    {
        "id": "0pDT8WvJXiBq0hxYB2Cp",
        "name": "Salama - Saudi Character",
        "lang": "ar",
        "gender": "male",
        "age": "young",
        "preview": "https://api.us.elevenlabs.io/v1/voices/0pDT8WvJXiBq0hxYB2Cp/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ3b3Jrc3BhY2VfaWQiOiI3OGM0MzkxZWMxY2E0Y2RjOWRiMGZmOGY0MjQ1MDQwNSIsImZpbGVuYW1lIjoiOTkzZTgzM2UtOTdiNy00N2UwLWI0YTMtMjNiYzViNDI0ZGViLm1wMyIsInRpbWVzdGFtcCI6MTc5NjY1MjAwMDAwMDAwMH0%3D",
        "default": true
    },
    {
        "id": "lhTvHflPVOqgSWyuWQry",
        "name": "Hina – cute and friendly",
        "lang": "ja",
        "gender": "female",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/user/xFft2c5jzHWjIfG75kSHk8ivMFN2/voices/lhTvHflPVOqgSWyuWQry/7xnoSElkctXGFkLGKS2v.mp3",
        "default": true
    },
    {
        "id": "hMK7c1GPJmptCzI4bQIu",
        "name": "Sameno - inviting, Clear and Steady",
        "lang": "ja",
        "gender": "female",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/a3c6d5f3415a419386fef3f38b7a23cd/voices/hMK7c1GPJmptCzI4bQIu/VlW4Rtsov6JM92J4sl6T.mp3",
        "default": false
    },
    {
        "id": "8G6jifm9f1BhHXadvwOt",
        "name": "Kang - Calm, Deep Korean Storyteller",
        "lang": "ko",
        "gender": "male",
        "age": "middle_aged",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/ae189be18fa3429f81c37b43ed252985/voices/8G6jifm9f1BhHXadvwOt/6f2drT13Bbkop5aQAKhX.mp3",
        "default": true
    },
    {
        "id": "IAETYMYM3nJvjnlkVTKI",
        "name": "Deoksu - Joyful, Clear and Rich",
        "lang": "ko",
        "gender": "male",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/user/hSWXaUomcSNh92DBdVimNedwBFB2/voices/IAETYMYM3nJvjnlkVTKI/51fb1e66-3f99-41f4-bbf9-2bd8de1491a5.mp3",
        "default": false
    },
    {
        "id": "WFSxKvz27RguNRD3Phoq",
        "name": "Wesley Bessa - Narration Storyteller",
        "lang": "pt",
        "gender": "male",
        "age": "young",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/a1e4d296920843238c86463764269203/voices/WFSxKvz27RguNRD3Phoq/0jtAjFpnvgjhrcCjPV1Q.mp3",
        "default": true
    },
    {
        "id": "HReOQZPV9tH5iTEnSbGo",
        "name": "Bianca - Raspy and Animated",
        "lang": "pt",
        "gender": "female",
        "age": "old",
        "preview": "https://api.us.elevenlabs.io/v1/voices/HReOQZPV9tH5iTEnSbGo/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ3b3Jrc3BhY2VfaWQiOiIxZGEwNmVhNjc5YTU0OTc1YWQ5NmEyMjIxZmU2NTMwZCIsImZpbGVuYW1lIjoiMzRlYzg0ODgtNzI4Mi00Y2U4LTg4ZTItYTQ1M2M5NjU4YjgyLm1wMyIsInRpbWVzdGFtcCI6MTc5NjY1MjAwMDAwMDAwMH0%3D",
        "default": false
    },
    {
        "id": "RxivyypsDodFBfmDDOZF",
        "name": "Mila Svetlova - Russian Fairy",
        "lang": "ru",
        "gender": "female",
        "age": "young",
        "preview": "https://api.us.elevenlabs.io/v1/voices/RxivyypsDodFBfmDDOZF/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ3b3Jrc3BhY2VfaWQiOiIxZmM5OTc0YzRmZmY0MmYyODY2OGFkMTU4ODViODNhNyIsImZpbGVuYW1lIjoiQ05zOVhvb0wxVVp3d1hTaFN2WE4ubXAzIiwidGltZXN0YW1wIjoxNzk2NjUyMDAwMDAwMDAwfQ%3D%3D",
        "default": true
    },
    {
        "id": "0vJ96DzHePfGJitmI6UX",
        "name": "Ivan - New Year Storyteller",
        "lang": "ru",
        "gender": "male",
        "age": "old",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/workspace/895c1930e98243e09443521cc281b55d/voices/0vJ96DzHePfGJitmI6UX/BCqOLJmVaipS8SZEQh5B.mp3",
        "default": false
    },
    {
        "id": "uQyqjJGSy9EJK7ZcWe4B",
        "name": "Lunetta - Friendly, Calm and Breathy",
        "lang": "id",
        "gender": "female",
        "age": "middle_aged",
        "preview": "https://storage.googleapis.com/eleven-public-prod/database/user/xOQkNG9ZdeSEQJSIIwk34YIhFry1/voices/uQyqjJGSy9EJK7ZcWe4B/GQiKOh1PUODDpDL2uKAl.mp3",
        "default": true
    }
];
