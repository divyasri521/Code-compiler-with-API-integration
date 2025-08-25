# CodeRunner - Online Compiler

A modern, responsive online code compiler built with the MERN stack (MongoDB, Express.js, React, Node.js) with API integration and comprehensive logging.

## 🚀 Features

- **Multi-language Support**: JavaScript, Python, Java, C++, C
- **Real-time Code Execution**: Execute code instantly with live output
- **Syntax Highlighting**: Beautiful code editor with language-specific syntax highlighting
- **Execution Logging**: All code executions are logged to MongoDB with detailed statistics
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices
- **Modern UI**: Beautiful gradient design with smooth animations
- **API Integration**: Support for external compilation APIs (JDoodle)
- **Execution Statistics**: Track performance metrics and usage patterns
- **Error Handling**: Comprehensive error reporting and debugging

## 🛠️ Tech Stack

### Frontend
- **React 19** - Modern React with hooks
- **Vite** - Fast build tool and dev server
- **CodeMirror** - Advanced code editor with syntax highlighting
- **CSS3** - Modern styling with gradients and animations
- **Responsive Design** - Mobile-first approach

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database for logging
- **Mongoose** - MongoDB object modeling
- **Axios** - HTTP client for API calls
- **Helmet** - Security middleware
- **Rate Limiting** - API protection

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- Git

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd online-compiler-mern/backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create environment file:**
   ```bash
   cp env.example .env
   ```

4. **Configure environment variables:**
   ```env
   PORT=8080
   NODE_ENV=development
   MONGO_URI=mongodb://localhost:27017/online-compiler
   FRONTEND_URL=http://localhost:5173
   ```

5. **Start the backend server:**
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd online-compiler-mern/frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

## 🌐 Usage

1. **Open your browser** and navigate to `http://localhost:5173`
2. **Select a programming language** from the dropdown
3. **Write your code** in the editor
4. **Click "Run Code"** to execute
5. **View the output** in the results panel
6. **Check execution history** by clicking the menu button

## 🔧 Configuration

### MongoDB Setup

#### Local MongoDB
1. Install MongoDB on your system
2. Start MongoDB service
3. Create a database named `online-compiler`

#### MongoDB Atlas (Cloud)
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Get your connection string
4. Update `MONGO_URI` in your `.env` file

### External API Integration (Optional)

For enhanced compilation capabilities, you can integrate with JDoodle API:

1. Sign up at [JDoodle](https://www.jdoodle.com/)
2. Get your API credentials
3. Add to your `.env` file:
   ```env
   JDOODLE_CLIENT_ID=your_client_id
   JDOODLE_CLIENT_SECRET=your_client_secret
   ```

## 📊 API Endpoints

### Execution
- `POST /api/execute` - Execute code
- `GET /api/execute/languages` - Get supported languages

### Logs
- `GET /api/logs` - Get execution logs with pagination
- `GET /api/logs/:id` - Get specific log
- `GET /api/logs/stats/summary` - Get execution statistics
- `DELETE /api/logs/:id` - Delete specific log

### Health
- `GET /api/health` - Server health check

## 🎨 Customization

### Adding New Languages

1. **Backend**: Add language configuration in `src/routes/execute.js`
2. **Frontend**: Add language to the selector in `components/LanguageSelector.jsx`

### Styling

The application uses CSS modules and custom properties. Main styles are in:
- `src/App.css` - Global styles
- `src/components/*.css` - Component-specific styles

### Themes

The code editor supports different themes. Modify the `theme` prop in `CodeEditor.jsx`.

## 🚀 Deployment

### Backend Deployment

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Deploy to your preferred platform:**
   - Heroku
   - Vercel
   - Railway
   - DigitalOcean

3. **Set environment variables** in your deployment platform

### Frontend Deployment

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Deploy the `dist` folder** to:
   - Netlify
   - Vercel
   - GitHub Pages
   - Any static hosting service

## 🔒 Security Features

- **Rate Limiting**: Prevents API abuse
- **Input Validation**: Sanitizes user input
- **CORS Protection**: Configurable cross-origin requests
- **Helmet**: Security headers
- **Environment Variables**: Secure configuration

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (320px - 767px)

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Check if MongoDB is running
   - Verify connection string in `.env`
   - Ensure network connectivity

2. **Code Execution Fails**
   - Check if language compilers are installed
   - Verify API credentials (if using external APIs)
   - Check server logs for errors

3. **Frontend Not Loading**
   - Ensure backend is running
   - Check CORS configuration
   - Verify API endpoints

### Development Tips

- Use `npm run dev` for development with hot reload
- Check browser console for frontend errors
- Monitor server logs for backend issues
- Use MongoDB Compass for database management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- CodeMirror for the excellent code editor
- MongoDB for the database
- React team for the amazing framework
- The open-source community for inspiration

---

**Happy Coding! 🚀**
