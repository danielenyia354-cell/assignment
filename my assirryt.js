const http = require('http');
const url = require('url');
const PORT = 3000;
const EXTERNAL_API = 'http://jsonplaceholder.typicode.com';

// --- HELPER FUNCTIONS FOR EXTERNAL API FETCHING ---

/**
 * Fetches user data from JSONPlaceholder API
 * @param {string} userId - The user ID to fetch (1-10)
 * @param {function} callback - Callback function(error, data)
 */
function fetchUserData(userId, callback) {
    const apiUrl = `${EXTERNAL_API}/users/${userId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const userData = JSON.parse(data);
                // Check if resource was found (JSONPlaceholder returns {} for not found)
                if (Object.keys(userData).length === 0) {
                     return callback(null, { message: "User not found." });
                }
                const formattedData = {
                    id: userData.id,
                    name: userData.name,
                    username: userData.username,
                    email: userData.email,
                    city: userData.address?.city,
                    company: userData.company?.name
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

/**
 * Fetches post data from JSONPlaceholder API
 * @param {string} postId - The post ID to fetch (1-100)
 * @param {function} callback - Callback function(error, data)
 */
function fetchPostData(postId, callback) {
    const apiUrl = `${EXTERNAL_API}/posts/${postId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const postData = JSON.parse(data);
                if (Object.keys(postData).length === 0) {
                     return callback(null, { message: "Post not found." });
                }
                const formattedData = {
                    id: postData.id,
                    userId: postData.userId,
                    title: postData.title,
                    body: postData.body
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

/**
 * Fetches todo data from JSONPlaceholder API
 * @param {string} todoId - The todo ID to fetch (1-200)
 * @param {function} callback - Callback function(error, data)
 */
function fetchTodoData(todoId, callback) {
    const apiUrl = `${EXTERNAL_API}/todos/${todoId}`;
    http.get(apiUrl, (response) => {
        let data = '';
        response.on('data', (chunk) => {
            data += chunk;
        });
        response.on('end', () => {
            try {
                const todoData = JSON.parse(data);
                if (Object.keys(todoData).length === 0) {
                     return callback(null, { message: "Todo not found." });
                }
                const formattedData = {
                    id: todoData.id,
                    userId: todoData.userId,
                    title: todoData.title,
                    completed: todoData.completed
                };
                callback(null, formattedData);
            } catch (error) {
                callback(error, null);
            }
        });
    }).on('error', (error) => {
        callback(error, null);
    });
}

// --- HELPER FUNCTIONS FOR SERVER RESPONSE ---

// Helper to send JSON responses
function sendJsonResponse(res, statusCode, data) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
}

// Helper to send HTML responses
function sendHtmlResponse(res, statusCode, html) {
    res.writeHead(statusCode, { 'Content-Type': 'text/html' });
    res.end(html);
}

// Function to generate the welcome HTML
function getWelcomePageHtml() {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GIDA Skillup API Proxy</title>
    <style>
        body { font-family: sans-serif; margin: 20px; }
        h1 { color: #333; }
        ul { list-style-type: none; padding: 0; }
        li { margin-bottom: 10px; padding: 5px; border-bottom: 1px dashed #eee; }
        code { background-color: #f4f4f4; padding: 2px 4px; border-radius: 4px; }
        a { color: #007bff; text-decoration: none; }
    </style>
</head>
<body>
    <h1>🚀 GIDA Skillup API Proxy Server</h1>
    <p>This proxy server uses the native Node.js HTTP module to serve formatted data from 
    <a href="${EXTERNAL_API}">${EXTERNAL_API}</a>.</p>
    
    <h2>Available GET Endpoints:</h2>
    <ul>
        <li>
            <strong>/users?id={userId}</strong> 
            <br>Usage: <code>/users?id=1</code> (<a href="/users?id=1">Example</a>)
        </li>
        <li>
            <strong>/posts?id={postId}</strong> 
            <br>Usage: <code>/posts?id=5</code> (<a href="/posts?id=5">Example</a>)
        </li>
        <li>
            <strong>/todos?id={todoId}</strong> 
            <br>Usage: <code>/todos?id=10</code> (<a href="/todos?id=10">Example</a>)
        </li>
    </ul>
    <p><strong>Note:</strong> The <code>id</code> query parameter is required for all resource endpoints.</p>
</body>
</html>
    `;
}

// --- MAIN SERVER LOGIC ---

const server = http.createServer((req, res) => {
    // Parse the request URL to get the path and query parameters
    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;
    const query = parsedUrl.query;

    // The assignment specifies only GET methods for reading data
    if (req.method !== 'GET') {
        sendJsonResponse(res, 405, { 
            error: 'Method Not Allowed', 
            message: `Only GET method is supported on this proxy server. Received ${req.method}.` 
        });
        return;
    }

    switch (path) {
        case '/':
            // 1. GET / - Welcome Page
            sendHtmlResponse(res, 200, getWelcomePageHtml());
            break;

        case '/users':
        case '/posts':
        case '/todos':
            // Shared logic for all resource endpoints: /users, /posts, /todos
            const resourceId = query.id;

            // Handle 400 Bad Request if 'id' is missing
            if (!resourceId || isNaN(parseInt(resourceId))) {
                sendJsonResponse(res, 400, { 
                    error: 'Bad Request', 
                    message: `The 'id' query parameter is required and must be a number for the ${path} endpoint.` 
                });
                return;
            }

            // Determine which fetch function to call based on the path
            let fetchFunc;
            if (path === '/users') {
                fetchFunc = fetchUserData;
            } else if (path === '/posts') {
                fetchFunc = fetchPostData;
            } else { // path === '/todos'
                fetchFunc = fetchTodoData;
            }

            // Call the appropriate helper function
            fetchFunc(resourceId, (error, data) => {
                if (error) {
                    console.error(`Error fetching data for ${path} ID ${resourceId}:`, error.message);
                    // Handle 500 Internal Server Error
                    sendJsonResponse(res, 500, { 
                        error: 'Internal Server Error', 
                        message: 'Failed to fetch data from the external API due to a server error.' 
                    });
                    return;
                }

                // Success: send 200 OK with the formatted data
                sendJsonResponse(res, 200, data);
            });
            break;

        default:
            // 5. 404 Handler for all other routes
            sendJsonResponse(res, 404, {
                error: 'Not Found',
                message: `Endpoint ${path} not found.`,
                availableEndpoints: ['/', '/users?id={num}', '/posts?id={num}', '/todos?id={num}']
            });
            break;
    }
});

// Start the server listening on the specified port
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log('Press Ctrl+C to stop the server.');
});
