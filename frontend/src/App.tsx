import { OrderProvider } from "@/contexts/OrderContext";
import { AppRoutes } from "@/routes/AppRoutes";

export default function App() {
  return (
    <OrderProvider>
      <AppRoutes />
    </OrderProvider>
  );
}
