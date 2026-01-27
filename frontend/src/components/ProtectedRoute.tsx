import { Navigate, Outlet } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { toast } from 'sonner';
import { useEffect } from 'react';

interface ProtectedRouteProps {
    allowedRoles?: string[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
    const { user, isLoggedIn } = useUser();

    useEffect(() => {
        if (isLoggedIn && allowedRoles && !allowedRoles.includes(user.role)) {
            toast.error("접근 권한이 없습니다.");
        }
    }, [isLoggedIn, user.role, allowedRoles]);

    if (!isLoggedIn) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}
