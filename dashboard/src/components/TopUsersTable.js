function TopUsersTable({ users }) {

    return (

        <div
            style={{
                background: "#1b1b1b",
                borderRadius: 12,
                padding: 20,
                flex: 1
            }}
        >

            <h3>👤 Top Risk Users</h3>

            <table
                style={{
                    width: "100%",
                    color: "white"
                }}
            >

                <thead>

                    <tr>

                        <th align="left">User</th>

                        <th align="right">Cases</th>

                    </tr>

                </thead>

                <tbody>

                    {users.map(user => (

                        <tr key={user._id}>

                            <td>

                                {user._id}

                            </td>

                            <td align="right">

                                {user.count}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}

export default TopUsersTable;