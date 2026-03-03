# Bolt Builder - AI-Powered Web Builder

A full-stack application that uses Gemini AI to generate web projects from natural language descriptions. Users describe what they want to build, and the AI generates a complete, production-ready project with real-time streaming updates.

# Images

![Loader 1](/frontend/public/1.png)

![Loader 2](/frontend/public/2.png)

![Loader 3](/frontend/public/3.png)

![Loader 4](/frontend/public/4.png)

## Features

- **Natural Language Input**: Describe your project in plain English
- **AI Template Detection**: Automatically determines the best framework (React, Next.js, or Node.js)
- **Real-time Streaming**: SSE (Server-Sent Events) for real-time build updates
- **Live File Explorer**: Dynamic file tree that updates as files are generated
- **Code Editor**: Monaco editor for viewing generated source files
- **Build Steps**: Visual progress tracking with real-time status updates
- **Terminal Output**: Live streaming of build process output

## Project Structure

```
bolt-builder/
├── backend/                 # Express.js backend with Gemini integration
│   ├── src/
│   │   ├── index.ts         # Express app and routes
│   │   ├── llm/
│   │   │   └── gemini.ts    # Gemini AI integration with SSE streaming
│   │   ├── basePrompt/      # Template prompts for different frameworks
│   │   │   ├── react.ts
│   │   │   ├── next.ts
│   │   │   └── node.ts
│   │   ├── utils/
│   │   └── prompts.ts       # System prompts
│   └── package.json
│
└── frontend/                # React + Vite frontend
    ├── src/
    │   ├── components/
    │   │   ├── LandingPage.tsx      # Landing page with prompt input
    │   │   ├── BuilderPage.tsx      # Main builder with SSE connection
    │   │   ├── StepsPanel.tsx       # Build steps tracker
    │   │   ├── DirectoryTree.tsx    # File explorer
    │   │   ├── CodeEditor.tsx       # Monaco code editor
    │   │   └── Terminal.tsx         # Terminal output
    │   ├── utils/
    │   │   └── axios.ts             # API client config
    │   └── App.tsx
    └── package.json
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- Gemini API key (get from [Google AI Studio](https://aistudio.google.com/))

### Backend Setup

1. Navigate to the backend directory:

    ```bash
    cd backend
    ```

2. Install dependencies:

    ```bash
    npm install
    ```

3. Create a `.env` file from the example:

    ```bash
    cp .env.example .env
    ```

4. Update `.env` with your configuration:

    ```env
    PORT=3000
    GEMINI_API_KEY=your_actual_gemini_api_key
    FRONTEND_URL=http://localhost:5173
    ```

5. Start the development server:
    ```bash
    npm run dev
    ```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:

    ```bash
    cd frontend
    ```

2. Install dependencies:

    ```bash
    npm install
    ```

3. Create a `.env` file from the example:

    ```bash
    cp .env.example .env
    ```

4. The default backend URL should be fine (`http://localhost:3000`)

5. Start the development server:
    ```bash
    npm run dev
    ```

The frontend will typically run on `http://localhost:5173`

## Usage

1. Open your browser to `http://localhost:5173`
2. Describe the project you want to build in the text area
3. Click "Start Building"
4. The AI will:
    - Analyze your prompt and select the best framework
    - Generate project files
    - Stream updates in real-time
5. Watch the build progress in the Steps panel
6. View generated files in the File Explorer
7. Select files to view their code in the Monaco editor
8. Monitor build output in the Terminal

## API Endpoints

### POST `/template`

Analyzes the prompt and determines the best framework.

**Request:**

```json
{
    "prompt": "Create a modern portfolio website"
}
```

**Response:**

```json
{
    "template": "react"
}
```

### GET `/chat?prompt=<prompt>&template=<template>`

Streams the AI-generated project via Server-Sent Events.

**Query Parameters:**

- `prompt`: The user's project description
- `template`: The selected framework (react, next, or node)

**Response Stream (SSE):**

```
data: {"type":"step","status":"in_progress","title":"Analyzing prompt"}

data: {"type":"file","path":"src/App.tsx","content":"..."}

data: {"type":"output","data":"..."}

data: {"type":"complete","message":"Build completed!"}
```

## Real-time Features

### Server-Sent Events (SSE)

The `/chat` endpoint uses SSE to stream real-time updates:

1. **Step Updates**: Track build progress with status changes
2. **File Creation**: Get notified when files are generated
3. **Terminal Output**: Receive build process output
4. **Completion**: Know when the build is finished

### Frontend Data Binding

BuilderPage automatically:

- Updates step status in real-time
- Builds the file tree as files arrive
- Streams terminal output
- Maintains file content for the editor

## Technology Stack

### Backend

- **Express.js**: Web framework
- **TypeScript**: Type-safe development
- **Google GenAI**: Gemini API integration
- **CORS**: Cross-origin request handling

### Frontend

- **React**: UI framework
- **Vite**: Fast build tool
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Monaco Editor**: Advanced code editor
- **React Router**: Client-side routing
- **Axios**: HTTP client

## Configuration

### Environment Variables

**Backend (.env)**:

```
PORT=3000                           # Server port
GEMINI_API_KEY=your_api_key        # Google Gemini API key
FRONTEND_URL=http://localhost:5173 # Frontend URL for CORS
```

**Frontend (.env)**:

```
VITE_BACKEND_URL=http://localhost:3000 # Backend API URL
```

## Building for Production

### Backend

```bash
npm run build
npm start
```

### Frontend

```bash
npm run build
npm run preview
```

## Troubleshooting

### SSE Connection Issues

- Ensure backend is running on the correct port
- Check CORS configuration in `.env`
- Verify `VITE_BACKEND_URL` matches your backend

### Template Detection Failure

- Make sure GEMINI_API_KEY is valid
- Check that your prompt is descriptive enough
- Review console logs for more details

### File Tree Not Updating

- Check browser console for SSE errors
- Monitor network tab for streaming responses
- Verify file path parsing in BuilderPage

## Future Enhancements

- [ ] File download functionality
- [ ] Project deployment options
- [ ] Extended framework support
- [ ] Custom component library
- [ ] Edit and regenerate features
- [ ] User authentication
- [ ] Project history and saving
- [ ] Collaborative building

## License

MIT

## Support

For issues and features requests, please create an issue on the repository.
