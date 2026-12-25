import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Favourites from './pages/Favourites.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import RecipeDetail from './pages/RecipeDetail.jsx';
import Recipes from './pages/Recipes.jsx';
import Register from './pages/Register.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="recipes" element={<Recipes />} />
        <Route path="recipes/:slug" element={<RecipeDetail />} />
        <Route path="favourites" element={<Favourites />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
