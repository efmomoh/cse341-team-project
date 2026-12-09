const paginationState = {
    page: 1,
    limit: 10,
    sort: 'username',
    order: 'asc',
    totalItems: 0,
    totalPages: 0
};

async function init(){

const userTemplate = document.querySelector('#user-card-template');
const userCardContainer = document.querySelector('#user-cards-container');
const message = document.querySelector('#message');
const editTemplate = document.querySelector("#user-edit-form-template");
const messageContainer = document.querySelector("#message-container");

const allUsersMap = new Map();

populatePage(allUsersMap,userCardContainer,userTemplate,message,messageContainer);

document.querySelector(".clear-message").addEventListener('click', () => {
   clearMessage(message,messageContainer);
});
const prevBtn = document.querySelector('#prev-page-btn');
const nextBtn = document.querySelector('#next-page-btn');

if (prevBtn) {
    prevBtn.addEventListener('click', () => {
        if (paginationState.page > 1) {
            paginationState.page -= 1;
            populatePage(allUsersMap, userCardContainer, userTemplate, message, messageContainer);
        }
    });
}

if (nextBtn) {
    nextBtn.addEventListener('click', () => {
        if (paginationState.page < paginationState.totalPages) {
            paginationState.page += 1;
            populatePage(allUsersMap, userCardContainer, userTemplate, message, messageContainer);
        }
    });
}

userCardContainer.addEventListener('click', async(event) => {
    const clickedElement = event.target;


    if(clickedElement.classList.contains('user-cancel-button')){
        renderData(allUsersMap,userCardContainer,userTemplate);
        clearMessage(message,messageContainer);
        return;
    }

    const userCard = clickedElement.closest('.user-card');
    const userAction = clickedElement.closest('button[data-action]');

    if(!userAction) return;

    const userId = userCard.dataset.userid;
    const user = allUsersMap.get(userId);
    if(!user) return;
    

    if(userAction.dataset.action === 'edit'){
        showEditor(userCard,user,editTemplate,allUsersMap,userCardContainer,userTemplate,messageContainer,message); //
    }
    else if(userAction.dataset.action === 'delete'){
        const confirmDelete = confirm("Are you sure you want to delete this user?");
        if(confirmDelete){
              await deleteUser(userId,message,messageContainer,allUsersMap);

            if(allUsersMap.size === 0){
                message.textContent = "No users found";
                messageContainer.classList.add('show');
                return;
            }else{
             renderData(allUsersMap,userCardContainer,userTemplate);
            }
        }
    }
})
};



init();


// fn's

async function populatePage(allUsers, userCardContainer, userTemplate, message, messageContainer) {
    try {
        const params = new URLSearchParams({
            page: String(paginationState.page),
            limit: String(paginationState.limit),
            sort: paginationState.sort,
            order: paginationState.order
        });

        const response = await fetchData(`/api/users?${params.toString()}`, 'GET');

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
            message.textContent = response.data?.message || 'Invalid pagination parameters.';
            messageContainer.classList.add('show');
            return;
        }

        if (response.status === 200) {
            const users = Array.isArray(response.data?.users) ? response.data.users : [];
            const meta = response.data?.pagination || {
                page: paginationState.page,
                limit: paginationState.limit,
                totalItems: users.length,
                totalPages: users.length > 0 ? 1 : 0
            };

            paginationState.page = meta.page ?? 1;
            paginationState.limit = meta.limit ?? 10;
            paginationState.totalItems = meta.totalItems ?? users.length;
            paginationState.totalPages = meta.totalPages ?? 0;

            allUsers.clear();

            if (users.length === 0) {
                userCardContainer.replaceChildren();
                message.textContent = 'No users found';
                messageContainer.classList.add('show');
                updatePaginationControls();
                return;
            }

            clearMessage(message, messageContainer);
            LoadUser(allUsers, users, true);
            renderData(allUsers, userCardContainer, userTemplate);
            updatePaginationControls();
        }
    } catch (error) {
        console.error('Failed to populate page:', error);
    }
}

function updatePaginationControls() {
    const infoEl = document.querySelector('#pagination-info');
    const prevBtn = document.querySelector('#prev-page-btn');
    const nextBtn = document.querySelector('#next-page-btn');

    if (!infoEl || !prevBtn || !nextBtn) return;

    const displayPage = paginationState.totalPages === 0 ? 0 : paginationState.page;
    infoEl.textContent = `Page ${displayPage} of ${paginationState.totalPages} (${paginationState.totalItems} total)`;

    prevBtn.disabled = paginationState.page <= 1 || paginationState.totalPages === 0;
    nextBtn.disabled = paginationState.page >= paginationState.totalPages || paginationState.totalPages === 0;
}

function LoadUser(allUsers,userData,isArray = false){
   if(!isArray){
       allUsers.set(userData._id, userData);
   } else {
       for(const user of userData){
           allUsers.set(user._id, user);
       }
   }
   
};

async function fetchData(url, method,optional=false){

  if(!url) throw new Error("URL is required");
   const options = {
      method: method,
      headers: {
            'Content-Type': 'application/json'
        }
  };
  if(optional){
      options.body = JSON.stringify(optional);
  }
  try {
    const response = await fetch(url, options); 
    const data = await response.json();

    return{
        status: response.status,
        data: data,
        ok: response.ok
    };

  } catch (error) {
    console.error("Error fetching data:", error);
    throw error;
  }
}

function renderData(allUsers,userCardContainer,userTemplate){
    const fragment = document.createDocumentFragment();
    for(const user of allUsers.values()){
        const userCard = userTemplate.content.cloneNode(true);
        userCard.querySelector('.user-card').dataset.userid = user._id? user._id : '';
        userCard.querySelector('.user-id').textContent = user._id? user._id : '';
        userCard.querySelector('.user-name').textContent = user.name? user.name :'';
        userCard.querySelector('.user-username').textContent = user.username? user.username : '';
        userCard.querySelector('.user-email').textContent = user.email? user.email : '';
        userCard.querySelector('.user-role').textContent = user.role?.name ? user.role.name : '';
        fragment.appendChild(userCard);
    };
    userCardContainer.replaceChildren(fragment);
};

async function deleteUser(userId,message,messageContainer,allUsers){

    const deleteRoute = `/api/users/${userId}`;
    const response = await fetchData(deleteRoute, 'DELETE');

    if(response.status === 203){
        allUsers.delete(userId);
        message.textContent = "User deleted successfully";
        messageContainer.classList.add("show");

        return;
    }
    else if(response.status === 401){
        window.location.href = '/login';
    }
    else if(response.status === 403){
        message.textContent = response.data.message || "Forbidden";
    }
    else if(response.status === 404){
        message.textContent = response.data.message || "User not found";
    }else if(response.status === 500){
    message.textContent = response.data.message || "Internal server error";
    }
    else{
        message.textContent = response.data.message || "An error occurred";
    }
    messageContainer.classList.add("show");
}

function showEditor(userCard,user,editTemplate,allUsersMap,userCardContainer,userTemplate,messageContainer,message){

 const editor = editTemplate.content.cloneNode(true);

 const form = editor.querySelector('form');
 form.querySelector('#name').value = user.name || "N/A";
 form.querySelector('#username').value = user.username || "N/A";
 form.querySelector('#email').value = user.email || "N/A";

 form.addEventListener('submit', (event) => saveUser(event,user._id,allUsersMap,userCardContainer,userTemplate,messageContainer,message));
 userCard.replaceWith(editor);
 form.querySelector('#name').focus();
}



async function saveUser(event,userId,allUsersMap,userCardContainer,userTemplate,messageContainer,message){

    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    const updateRoute  = `/api/users/${userId}`;

    const response = await fetchData(updateRoute, 'PUT', body);

    if(response.status === 200){
        allUsersMap.set(userId, response.data);
        message.textContent = `User ${response.data.name} data updated successfully`;
        renderData(allUsersMap,userCardContainer,userTemplate);
        messageContainer.classList.add("show");
        return;
    }
    else if(response.status === 400){
        message.textContent = response.data.message || "Bad request";
    }
    else if(response.status === 403){
        message.textContent = response.data.message || "Forbidden";
    }
    else if(response.status === 404){
        message.textContent = response.data.message || "User not found";
    }
    else if(response.status === 500){
        message.textContent = response.data.message || "Internal server error";
    }
    else if(response.status === 401){
        window.location.href = '/login';
    }
    messageContainer.classList.add("show");
}
function clearMessage(message,messageContainer){
    message.textContent = "";
    messageContainer.classList.remove('show');
}
