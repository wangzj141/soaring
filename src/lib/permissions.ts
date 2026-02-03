export type Role = '管理员' | '产品经理' | '开发工程师' | '测试工程师';

export type Permission =
    | 'create_product' | 'edit_product' | 'delete_product'
    | 'create_requirement' | 'edit_requirement' | 'delete_requirement'
    | 'create_iteration' | 'edit_iteration' | 'delete_iteration'
    | 'create_bug' | 'edit_bug' | 'delete_bug'
    | 'manage_users';

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
    '管理员': [
        'create_product', 'edit_product', 'delete_product',
        'create_requirement', 'edit_requirement', 'delete_requirement',
        'create_iteration', 'edit_iteration', 'delete_iteration',
        'create_bug', 'edit_bug', 'delete_bug',
        'manage_users'
    ],
    '产品经理': [
        'create_product', 'edit_product',
        'create_requirement', 'edit_requirement', 'delete_requirement',
        'create_iteration', 'edit_iteration', 'delete_iteration',
        'create_bug'
    ],
    '开发工程师': [
        'create_bug', 'edit_bug'
    ],
    '测试工程师': [
        'create_bug', 'edit_bug', 'delete_bug'
    ]
};

export function hasPermission(role: Role | string | undefined, permission: Permission): boolean {
    if (!role) return false;
    const permissions = ROLE_PERMISSIONS[role as Role] || [];
    return permissions.includes(permission);
}
