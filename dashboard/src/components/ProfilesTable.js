function ProfilesTable({ profiles }) {

    return (
        <table border="1" cellPadding="8">

            <thead>
                <tr>
                    <th>User</th>
                    <th>Avg Amount</th>
                    <th>Txn Count</th>
                </tr>
            </thead>

            <tbody>
                {profiles.slice(0, 20).map((p) => (
                    <tr key={p.user_id}>
                        <td>{p.user_id}</td>
                        <td>{p.avg_amount}</td>
                        <td>{p.transaction_count}</td>
                    </tr>
                ))}
            </tbody>

        </table>
    );
}

export default ProfilesTable;