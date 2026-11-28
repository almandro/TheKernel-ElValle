import { createBrowserRouter } from "react-router-dom";
import { AdminPage } from "../features/admin/AdminPage";
import { ComandasPage } from "../features/cocina/ComandasPage";
import { MeseroPage } from "../features/mesero/MeseroPage";
import { SelectorPerfil } from "../features/perfil/SelectorPerfil";
import { Layout } from "./Layout";

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <SelectorPerfil /> },
      { path: "/mesero/:vista?", element: <MeseroPage /> },
      { path: "/kds", element: <ComandasPage area="TODAS" /> },
      { path: "/cocina", element: <ComandasPage area="COCINA" /> },
      { path: "/barra", element: <ComandasPage area="BARRA" /> },
      { path: "/admin/:seccion?", element: <AdminPage /> },
    ],
  },
]);
