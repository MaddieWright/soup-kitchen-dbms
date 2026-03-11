## Starting the app 

1. If this is your first time using the app, run `npm install` in the client folder to install all required dependencies. 
2. Run `npm run dev` to build the frontend. 
3. You may also have to update [`vite.config.js`](./vite.config.js) with the tunnel port returned from remote-start.sh as well. By default, it is set to port 49241, but this may be different depending on your device. 

## Notes 

Note that you have to start the backend as well in order for the frontend to connect. You can follow the instructions in /team_89/README.md to run the remote-start.sh on school servers, and then server-tunnel.sh on local 

## Styling 

This project uses Ant Design for styling and prebuilt components. The full documentation can be found [`here`](https://ant.design/components/overview/)