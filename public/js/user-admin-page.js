async function init() {
    const userTemplate = document.querySelector('#user-card-template');
    const userCardContainer = document.querySelector('#user-cards-container');
    const message = document.querySelector('#message');
    const editTemplate = document.querySelector('#user-edit-form-template');
    const messageContainer = document.querySelector('#message-container');

    const searchInput = document.querySelector('#user-search-input');
    const roleFilter = document.querySelector('#user-role-filter');
    const clearFiltersButton = document.querySelector('#clear-filters-button');
    const prevPageButton = document.querySelector('#prev-page-button');
    const nextPageButton = document.querySelector('#next-page-button');
    const paginationInfo = document.querySelector('#pagination-info');

    const state = {
        page: 1,
        limit: 10,
        sort: 'username',
        order: 'asc',
        role: 'all',
        search: '',
        totalItems: 0,
        totalPages: 0
    };

    const allUsersMap = new Map();

    const uiRefs = {
        allUsers: allUsersMap,
        userCardContainer,
        userTemplate,
        message,
        messageContainer,
        prevPageButton,
        nextPageButton,
        paginationInfo
    };

    await populatePage(state, uiRefs);

    let searchDebounceTimer;
    searchInput?.addEventListener('input', (event) => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            state.search = event.target.value.trim();
            state.page = 1;
            populatePage(state, uiRefs);
        }, 250);
    });

    roleFilter?.addEventListener('change', (event) => {
        state.role = event.target.value;
        state.page = 1;
        populatePage(state, uiRefs);
    });

    clearFiltersButton?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (roleFilter) roleFilter.value = 'all';
        state.search = '';
        state.role = 'all';
        state.page = 1;
        clearMessage(message, messageContainer);
        populatePage(state, uiRefs);
    });

    prevPageButton?.addEventListener('click', () => {
        if (state.page > 1) {
            state.page -= 1;
            populatePage(state, uiRefs);
        }
    });

    nextPageButton?.addEventListener('click', () => {
        if (state.page < state.totalPages) {
            state.page += 1;
            populatePage(state, uiRefs);
        }
    });

    document.querySelector('.clear-message')?.addEventListener('click', () => {
        clearMessage(message, messageContainer);
    });

    userCardContainer.addEventListener('click', async (event) => {
        const clickedElement = event.target;

        if (clickedElement.classList.contains('user-cancel-button')) {
            renderData(allUsersMap, userCardContainer, userTemplate);
            clearMessage(message, messageContainer);
            return;
        }

        const userCard = clickedElement.closest('.user-card');
        const userAction = clickedElement.closest('button[data-action]');

        if (!userAction || !userCard) return;

        const userId = userCard.dataset.userid;
        const user = allUsersMap.get(userId);
        if (!user) return;

        if (userAction.dataset.action === 'edit') {
            showEditor(userCard, user, editTemplate, allUsersMap, userCardContainer, userTemplate, messageContainer, message);
        } else if (userAction.dataset.action === 'delete') {
            const confirmDelete = confirm('Are you sure you want to delete this user?');
            if (confirmDelete) {
                await deleteUser(userId, message, messageContainer, allUsersMap);

                if (allUsersMap.size === 0) {
                    userCardContainer.replaceChildren();
                    message.textContent = 'No users found';
                    messageContainer.classList.add('show');
                } else {
                    renderData(allUsersMap, userCardContainer, userTemplate);
                }
            }
        }
    });
}

init();

// fns
function updatePaginationControls(state, uiRefs) {
    const { prevPageButton, nextPageButton, paginationInfo } = uiRefs;
    if (!paginationInfo || !prevPageButton || !nextPageButton) return;

    const displayPage = state.totalPages === 0 ? 0 : state.page;
    paginationInfo.textContent = `Page ${displayPage} of ${state.totalPages} (${state.totalItems} total)`;

    prevPageButton.disabled = state.page <= 1 || state.totalPages === 0;
    nextPageButton.disabled = state.page >= state.totalPages || state.totalPages === 0;
}

async function populatePage(state, uiRefs) {
    const {
        allUsers,
        userCardContainer,
        userTemplate,
        message,
        messageContainer
    } = uiRefs;

    try {
        const params = new URLSearchParams({
            page: String(state.page),
            limit: String(state.limit),
            sort: state.sort,
            order: state.order
        });

        if (state.role && state.role !== 'all') {
            params.set('role', state.role);
        }

        if (state.search) {
            params.set('search', state.search);
        }

        const getUserRoute = `/api/users?${params.toString()}`;
        const response = await fetchData(getUserRoute, 'GET');

        if (response.status === 401) {
            window.location.href = '/login';
            return;
        }

        if (response.status === 500) {
            window.location.href = '/errors/500';
            return;
        }

        if (response.status === 404) {
            window.location.href = '/errors/404';
            return;
        }

        if (response.status === 400) {
            message.textContent = Array.isArray(response.data?.message)
                ? response.data.message.map((err) => err.msg).join(', ')
                : (response.data?.message || 'Invalid filter or search query');
            messageContainer.classList.add('show');
            return;
        }

        if (response.status === 200) {
            const users = Array.isArray(response.data?.users)
                ? response.data.users
                : (Array.isArray(response.data) ? response.data : (response.data ? [response.data] : []));

            const pagination = response.data?.pagination || {
                page: state.page,
                limit: state.limit,
                totalItems: users.length,
                totalPages: users.length > 0 ? 1 : 0
            };

            state.page = pagination.page ?? 1;
            state.limit = pagination.limit ?? 10;
            state.totalItems = pagination.totalItems ?? users.length;
            state.totalPages = pagination.totalPages ?? (users.length > 0 ? 1 : 0);

            allUsers.clear();

            if (users.length === 0) {
                userCardContainer.replaceChildren();
                message.textContent = 'No users found';
                messageContainer.classList.add('show');
                updatePaginationControls(state, uiRefs);
                return;
            }

            clearMessage(message, messageContainer);
            LoadUser(allUsers, users, true);
            renderData(allUsers, userCardContainer, userTemplate);
            updatePaginationControls(state, uiRefs);
        }
    } catch (error) {
        console.error('Failed to populate page:', error);
    }
}

function LoadUser(allUsers, userData, isArray = false) {
    if (!isArray) {
        allUsers.set(userData._id, userData);
    } else {
        for (const user of userData) {
            allUsers.set(user._id, user);
        }
    }
}

async function fetchData(url, method, optional = false) {
    if (!url) throw new Error('URL is required');
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    if (optional) {
        options.body = JSON.stringify(optional);
    }
    try {
        const response = await fetch(url, options);
        const data = await response.json();

        return {
            status: response.status,
            data: data,
            ok: response.ok
        };
    } catch (error) {
        console.error('Error fetching data:', error);
        throw error;
    }
}

function renderData(allUsers, userCardContainer, userTemplate) {
    const fragment = document.createDocumentFragment();
    for (const user of allUsers.values()) {
        const userCard = userTemplate.content.cloneNode(true);
        userCard.querySelector('.user-card').dataset.userid = user._id ? user._id : '';
        userCard.querySelector('.user-id').textContent = user._id ? user._id : '';
        userCard.querySelector('.user-name').textContent = user.name ? user.name : '';
        userCard.querySelector('.user-username').textContent = user.username ? user.username : '';
        userCard.querySelector('.user-email').textContent = user.email ? user.email : '';
        userCard.querySelector('.user-role').textContent = user.role?.name ? user.role.name : '';
        fragment.appendChild(userCard);
    }
    userCardContainer.replaceChildren(fragment);
}

async function deleteUser(userId, message, messageContainer, allUsers) {
    const deleteRoute = `/api/users/${userId}`;
    const response = await fetchData(deleteRoute, 'DELETE');

    if (response.status === 203) {
        allUsers.delete(userId);
        message.textContent = 'User deleted successfully';
        messageContainer.classList.add('show');
        return;
    } else if (response.status === 401) {
        window.location.href = '/login';
    } else if (response.status === 403) {
        message.textContent = response.data.message || 'Forbidden';
    } else if (response.status === 404) {
        message.textContent = response.data.message || 'User not found';
    } else if (response.status === 500) {
        message.textContent = response.data.message || 'Internal server error';
    } else {
        message.textContent = response.data.message || 'An error occurred';
    }
    messageContainer.classList.add('show');
}

function showEditor(userCard, user, editTemplate, allUsersMap, userCardContainer, userTemplate, messageContainer, message) {
    const editor = editTemplate.content.cloneNode(true);

    const form = editor.querySelector('form');
    form.querySelector('#name').value = user.name || 'N/A';
    form.querySelector('#username').value = user.username || 'N/A';
    form.querySelector('#email').value = user.email || 'N/A';

    form.addEventListener('submit', (event) => saveUser(event, user._id, allUsersMap, userCardContainer, userTemplate, messageContainer, message));
    userCard.replaceWith(editor);
    form.querySelector('#name').focus();
}

async function saveUser(event, userId, allUsersMap, userCardContainer, userTemplate, messageContainer, message) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    const updateRoute = `/api/users/${userId}`;

    const response = await fetchData(updateRoute, 'PUT', body);

    if (response.status === 200) {
        allUsersMap.set(userId, response.data);
        message.textContent = `User ${response.data.name} data updated successfully`;
        renderData(allUsersMap, userCardContainer, userTemplate);
        messageContainer.classList.add('show');
        return;
    } else if (response.status === 400) {
        message.textContent = response.data.message || 'Bad request';
    } else if (response.status === 403) {
        message.textContent = response.data.message || 'Forbidden';
    } else if (response.status === 404) {
        message.textContent = response.data.message || 'User not found';
    } else if (response.status === 500) {
        message.textContent = response.data.message || 'Internal server error';
    } else if (response.status === 401) {
        window.location.href = '/login';
    }
    messageContainer.classList.add('show');
}

function clearMessage(message, messageContainer) {
    message.textContent = '';
    messageContainer.classList.remove('show');
}